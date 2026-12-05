import { useEffect, useState } from 'react';
import { UserAuth } from '../context/AuthContext.jsx'
import { init, cleanup, GeneralSimObject, Force, initialiseSimulation, setCurrentSimulation, getCurrentSimulation } from '../physics.js';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import { supabase } from '../lib/supabaseClient.js';

async function getSimulations(userId) {

  // Retrieve instance from DB
  
  const { data, error } = await supabase.from('user_instances').select('*').eq('user_id', userId);

  if (error) {
    console.error(error.message);
    return {success: false, errorMessage: error.message};
  }

  console.log(data);
  return {success: true, data: data}
}

async function loadSimulation(instanceId) {

  // Loads simulation from DB given its instance ID

  // Load objects

  const { data: objectData, error: objectError } = await supabase.from('object_data').select('*').eq('instance_id', instanceId);

  if (objectError) {
    console.error(objectError.message);
    return {success: false, errorMessage: objectError.message};
  }

  // Load forces

  const { data: forceData, error: forceError } = await supabase.from('force_data').select('*').eq('instance_id', instanceId);

  if (forceError) {
    console.error(forceError.message);
    return {success: false, errorMessage: forceError.message};
  }

  // Reset simulation - don't want to combine the existing simulation with the newly loaded one

  setCurrentSimulation(initialiseSimulation('Create your own', null));

  // Instantiate objects and forces. simulation.objects and simulation.forces are handled here, and arrays in bidirectional hash map are initialised but empty

  objectData.forEach(row => {
    new GeneralSimObject(null, row);
  })

  forceData.forEach(row => {
    new Force(null, row);
  })

  // Add to bidirectional hash map

  // ensure a clean slate
  getCurrentSimulation().objectToForces = null;
  getCurrentSimulation().forceToObjects = null;

  // Load object / force connections

  const { data: appliedForcesData, error: appliedForcesError } = await supabase.from('applied_forces').select('*').eq('instance_id', instanceId);

  if (appliedForcesError) {
    console.error(appliedForcesError.message);
    return {success: false, errorMessage: appliedForcesError.message};
  }

  appliedForcesData.forEach(row => {

    const object = getCurrentSimulation().objects.get(row.object_id);
    const force = getCurrentSimulation().forces.get(row.force_id);

    if (!object || !force) return;

    getCurrentSimulation().objectToForces.get(object).push(force);
    getCurrentSimulation().forceToObjects.get(force).push(object);

  })
}

async function deleteSimulation(instanceId) {

  const { data, error } = await supabase.from('user_instances').delete().eq('instance_id', instanceId)

  if (error) {
    return { success: false, errorMessage: error.message }
  }

  return { success: true, data: data}

}
 
async function newSimulation() {

}

const ObjectSidebar = () => {
  return (
    <>
      <div className="sidebarEnd">
        <p style={{ margin: 0 }}>Object creation</p>
      </div>

      <div id="objectListContainer" style={{ height: '80%', maxHeight: '80%', overflowY: 'scroll' }}></div>

      <div id="newObjectButtonContainer" className="sidebarEnd">
        <button style={{ width: '90%', height: '80%', marginLeft: '5%', marginTop: '2.5%' }}>+ New Object</button>
      </div>
    </>
  )

}

const ForceSidebar = () => {
  return (
    <>
      <div className="sidebarEnd">
        <p style={{ margin: 0 }}>Force creation</p>
      </div>

      <div id="forceListContainer" style={{ height: '80%', maxHeight: '80%', overflowY: 'scroll' }}></div>

      <div id="newForceButtonContainer" className="sidebarEnd">
        <button style={{ width: '90%', height: '80%', marginLeft: '5%', marginTop: '2.5%' }}>+ New Force</button>
      </div>
    </>
  )
}

const ProjectileMotionSidebar = () => {

  return (
    <>
      <div style={{ height: '10%', maxHeight: '10%', backgroundColor: 'var(--dark-bg)' }}>

        <div style={{ height: '10%', display: 'flex', flexDirection: 'column', marginLeft: '10px' }}>
          <p style={{ width: '100%', height: 'calc(100% / 3)' }}>Edit simulation</p>
          <p>All units should be given in SI units.</p>
        </div>

        <div style={{ height: '80%', maxHeight: '80%', overflowY: 'scroll', display: 'flex', flexDirection: 'column', marginLeft: '10px' }}>
          <p style={{ width: '100%' }}>Edit cannon</p>

          <div style={{ height: 'calc(100% / 3)' }}>
            <div id='cannonProperties' className='propertyGrid'>
              <label htmlFor='editCannonAngle'>Cannon angle</label>
              <input id='editCannonAngle' type='number' name='angle' defaultValue={sim.cannon.angle} />

              <label htmlFor='editCannonballSpeed'>Cannonball speed</label>
              <input id='editCannonballSpeed' type='number' name='cannonballSpeed' defaultValue={Math.hypot(sim.cannon.cannonballVx, sim.cannon.cannonballVy)} />

              <label htmlFor='editCannonX'>Cannon X</label>
              <input id='editCannonX' type='number' name='cannonX' defaultValue={sim.cannon.x} />

              <label htmlFor='editCannonHeight'>Cannon height</label>
              <input id='editCannonHeight' type='number' name='cannonY' defaultValue={sim.cannon.y} />
            </div>
          </div>

          <div style={{ height: 'calc(100% / 3)' }}>
            <div style={{ height: '10%' }}>
              <p>Edit world</p>
            </div>
            <div id='simulationProperties' className='propertyGrid'>
              <label htmlFor='editGravity'>Gravity</label>
              <input id='editGravity' type='number' name='gravity' defaultValue={sim.gravity} />

              <label htmlFor='editAirResistance'>
                Air resistance
                <button className='tooltip' style={{ width: 16, height: 16 }} data-text='Drag force coeffecient. Use values between 0 and 0.001'>i</button>
              </label>
              <input id='editAirResistance' type='number' name='airResistance' defaultValue={sim.airResistance} />

              <label htmlFor='showVectors'>Show vectors</label>
              <input id='showVectors' type='checkbox' name='showVectors' defaultChecked={sim.showVectors} />

              <label htmlFor='showProjectilePath'>Show projectile path</label>
              <input id='showProjectilePath' type='checkbox' name='showProjectilePath' defaultChecked={sim.showProjectilePath} />
            </div>
          </div>

          <div style={{ height: 'calc(100% / 3)' }}>
            <div style={{ height: '10%' }}>
              <p>Edit projectiles</p>
            </div>
            <div id='cannonballProperties' className='propertyGrid'>
              <label htmlFor='editCannonballMass'>Cannonball mass</label>
              <input id='editCannonballMass' type='number' name='projectileMass' defaultValue={1} />

              <label htmlFor='editCannonballRadius'>Cannonball size</label>
              <input id='editCannonballRadius' type='number' name='projectileRadius' defaultValue={5} />
            </div>
          </div>
        </div>

        <div id='newObjectButtonContainer' style={{ width: '100%', height: '10%', backgroundColor: 'var(--dark-bg)' }}>
          <button id='fireCannonButton' style={{ width: '90%', height: '80%', marginLeft: '5%', marginTop: '2.5%' }}>Fire Cannon</button>
        </div>

      </div>


    </>
  )
}

const SavedSimulationItem = (props) => {

  const { session } = UserAuth();
  const userId = session?.user?.id; 

  return (
    <div key={props.instance_id} value={props.instance_id} className='simulationsListItem'>
      
      <p>{props.name}</p>
    
      <button onClick={e => {loadSimulation(e.currentTarget.parentElement.key, /* just finds the key (instance_id) of the parent div of this button*/ userId)}}>
        Load
      </button>

      <button onClick={e => {deleteSimulation(e.currentTarget.parentElement.key)}}>
        Delete
      </button>
    </div>
  )
}

const SavedSimulationsList = () => {

  const [simulations, setSimulations] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const { session } = UserAuth();
  const userId = session?.user?.id;
 
  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await getSimulations(userId);
      if (cancelled) return;

      if (result.errorMessage) {
        setErrorMessage(result.errorMessage);
      } else {
        setSimulations(result.data);
      }
      setLoading(false);
    }

    load();
    return () => { cancelled = true; };
  }, []);

  if (loading) return (
    <div style={{backgroundColor: 'var(--simulation-button)', height: '80%', display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
      <p>Loading...</p>
    </div>
  );
  if (errorMessage) return (
    <div style={{backgroundColor: 'var(--simulation-button)', height: '80%', display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
      <p>{errorMessage}</p>
    </div>
  );

  console.log(simulations);


  return (
    <>
      <div style={{backgroundColor: 'var(--simulation-button)', height: '80%', display: 'flex', flexDirection: 'column'}}>
        <div style={{overflowY: 'auto', height: '90%'}}>
          {
            (!simulations || simulations.length === 0) ?
              <p style={{margin: '10px'}}>Nothing to see here for now.</p> // fallback if none found
            :
            (simulations.map(sim => (
              <SavedSimulationItem key={sim.instance_id} instance_id={sim.instance_id} name={sim.instance_name} />
              
            )))
          }
        </div>

        <div className='simulationsListItem' style={{marginTop: 'auto', /* positions it at the bottom */ marginBottom: '10px'}}>
          <button onClick={newSimulation}>+ New Simulation</button>
        </div>
      </div>
    </>
  )

}


const SavedSimulationMenu = ({ onClose }) => {

  return (
    <div className="savedSimulationsMenu">

      <div style={{height: '10%', width: '100%', backgroundColor: 'var(--dark-bg)', display: 'flex', flexDirection: 'column'}}>
         {/* Header */}
      </div>

      <div style={{width: '100%', height: '80%', flex: 1, minHeight: 0, overflowY: 'auto'}}>
        {/* Body */}
        
        <div style={{width: '80%', height: '90%', borderRadius: '5px', justifySelf: 'center'}}>
          <h2 style={{height: '10%'}}>Saved simulations list</h2>

          <SavedSimulationsList />
        </div>


      </div>

      <div style={{height: '10%', width: '100%', backgroundColor: 'var(--dark-bg)', display: 'flex'}}>
         {/* Footer */}
         <button onClick={onClose}>Close</button>
      </div>

    </div>
  )
}

const SimulationPage = (props) => {

  const { logout } = UserAuth();
  const { settings } = useSettings();

  const navigate = useNavigate();
  const navigateSettings = () => {
    navigate('/settings');
  }

  const [ savedSimMenu, setSavedSimMenu ] = useState(false);

  useEffect(() => {
    init(settings);
    return () => cleanup();
  }, []);

  return (
    <>
      <header>
        <div style={{ width: '25%', display: 'flex', alignItems: 'center' }}>
          {/* Title */}
          <p style={{ fontSize: '35px', margin: '10px' }}>NS physics simulation</p>
        </div>

        <div id="simulationButtonsContainer" style={{ width: '25%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {/* Simulation buttons */}
          <button type="button" id="playPauseSimulation" data-action="playPauseSimulation" className="simulationButton" style={{margin: '0'}}>
            <span style={{ fontSize: '50px' }} className="material-symbols-outlined">play_pause</span>
          </button>
          <button type="button" data-action="stopSimulation" className="simulationButton">
            <span style={{ fontSize: '50px' }} className="material-symbols-outlined">stop_circle</span>
          </button>
          <button type="button" data-action="updateCanvas" className="simulationButton"></button>
          <button type="button" data-action="runSimulation" className="simulationButton"></button>
        </div>

        <div style={{ width: '25%', display: 'flex', flexDirection: 'row' }}>
          {/* Select sim */}
          <div style={{ width: '50%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <select id="selectSimType" data-lastselected="" style={{ width: '75%', height: '50%' }} defaultValue="Select sim type:">
              <option>Select sim type:</option>
              <option>Projectile motion</option>
              <option>Momentum</option>
              <option>Create your own</option>
            </select>
          </div>

          <div style={{ width: '50%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <button id="openSavedSimMenu" style={{ width: '60%', height: '50%' }} defaultValue="" onClick={() => setSavedSimMenu(true)}>
                Saved simulations
            </button>
          </div>

        </div>

        <div style={{ width: '25%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>

          <button type="button" onClick={navigateSettings} style={{ width: '75px', height: '75px', marginLeft: '10px' }}>
            <span style={{ fontSize: '50px' }} className="material-symbols-outlined">settings</span>
          </button>
          <button type="button" onClick={logout} style={{ width: '75px', height: '75px', marginLeft: '10px' }}>
            <span style={{ fontSize: '50px' }} className="material-symbols-outlined">logout</span>
          </button>
        </div>
      </header>

      {/* Canvas and sidebars */}
      <div style={{ display: 'flex', flexDirection: 'row', height: '90vh' }}>
        <br />

        {/* Object creation sidebar */}
        <div id="leftSidebar" className="sidebar">
          {props.leftSidebar}
        </div>

        <div id="centreContainer" style={{ backgroundColor: 'var(--primary-bg)', width: '70%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <canvas id="canvas"></canvas>
          <div><p></p></div>
        </div>

        {/* Force creation sidebar */}
        <div id="rightSidebar" className="sidebar">
          {props.rightSidebar}
        </div>
      </div>

      {savedSimMenu ? <SavedSimulationMenu onClose={() => setSavedSimMenu(false)}/> : null}
    </>
  )
}

export default SimulationPage