import React from 'react'
import { useNavigate } from 'react-router-dom'
import { UserAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { useSettings } from '../context/SettingsContext';
import { setSimulationSettings } from '../physics';

const SettingsPage = () => {

  const { session } = UserAuth();
  const { settings, setSettings } = useSettings();
  const { logout } = UserAuth();
  const navigate = useNavigate();
  const navigateSimulation = () => {
    navigate('/simulation');
  }

  const saveSettings = async (form) => {

    // Add all of the fields to a settings object

    const currentSettings = {};

    form.querySelectorAll('select, input[type="text"]').forEach(input => {
      if (input.name) {
        currentSettings[input.name] = input.value;
      }
    });

    form.querySelectorAll('input[type="number"]').forEach(input => {
      if (input.name) {
        currentSettings[input.name] = Number(input.value);
      }
    })

    form.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
      if (checkbox.name) {
        currentSettings[checkbox.name] = checkbox.checked;
      }
    })

    // Update local settings
    
    const applySettings = () => {
      document.getElementById('root').dataset.theme = currentSettings.theme;
      setSettings(currentSettings);

      // Export to physics.js. Since it is not a React module it cannot access useContext(), useState(), etc so setSimulationSettings() is used 
      setSimulationSettings(currentSettings);
    }

    applySettings();

    // Set to local storage

    localStorage.setItem(`nsphysics-${session?.user?.id}-theme`, settings.theme);

    // Update user_settings table
    
    const { data, error } = await supabase.from('user_settings').update({settings: currentSettings}).eq('user_id', session.user.id);
    if (error) {
        return {success: false, error: error}
    } else {
        return {sucess: true}
    }

    
  }

  const handleSettingsSubmit = e => {
    e.preventDefault();
    saveSettings(e.currentTarget);
  }

  return (
    <>
      <header>
        <div style={{ width: '25%', display: 'flex', alignItems: 'center' }}>
          {/* Title */}
          <p style={{ fontSize: '35px', margin: '10px' }}>Settings</p>
        </div>

        <div style={{ width: '25%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        </div>

        <div style={{ width: '25%', display: 'flex', flexDirection: 'row' }}>
        </div>

        <div style={{ width: '25%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>

          <button type="button" onClick={navigateSimulation} style={{ width: '75px', height: '75px', marginLeft: '10px' }}>
            <span style={{ fontSize: '50px' }} className="material-symbols-outlined">settings</span>
          </button>
          <button type="button" onClick={logout} style={{ width: '75px', height: '75px', marginLeft: '10px' }}>
            <span style={{ fontSize: '50px' }} className="material-symbols-outlined">logout</span>
          </button>
        </div>
      </header>

      <div style={{ display: 'flex', flexDirection: 'row', height: '90vh' }}>

        <div id="leftSidebar" className="sidebar">
        </div>

        <div style={{width: '70%', display: 'flex', flexDirection: 'column', border: '1px solid #000'}}>

          <div style={{width: '50%', paddingLeft: '10px'}}>
            <form onSubmit={handleSettingsSubmit}>
              <div><h2>Personalisation</h2></div>

              <div className="settingsGrid">

                <label htmlFor='selectTheme'>Menu theme:</label>
                <select id="selectTheme" name='theme' defaultValue={settings["theme"]}>
                  <option>Light mode</option>
                  <option>Dark mode</option>
                </select>

                <label htmlFor='editPlaybackSpeed'>Playback speed:</label>
                <input id='editPlaybackSpeed' type="number" name='playbackSpeed' defaultValue={settings["playbackSpeed"]}></input>

                <label htmlFor='editScale'>Canvas scale: </label>
                <input id='editScale' type="number" name='scale' defaultValue={settings["scale"]}></input>

                <label htmlFor='editGravity'>Gravity: </label>
                <input id='editGravity' type='number' name='gravity' defaultValue={settings["gravity"]}></input>

                <label htmlFor='editShowVectors'>Show vectors</label>
                <input id='editShowVectors' type='checkbox' name='showVectors' defaultChecked={settings["showVectors"]}/>

                <label htmlFor='editShowProjectilePath'>Show projectile path</label>
                <input id='editShowProjectilePath' type='checkbox' name='showProjectilePath' defaultChecked={settings["showProjectilePath"]}/>

              </div>
              <br />
              <button type="submit" style={{ width: '60px', height: '30px'}}>Save</button>
            </form>
          </div>

        </div>

      </div>
  
    </>
  )
}

export default SettingsPage