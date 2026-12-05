import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { UserAuth } from './AuthContext';
import { setSimulationSettings } from '../physics';

const defaultSettings = {
  theme: 'Dark mode',
  showVectors: false,
  showProjectilePath: false,
  playbackSpeed: 1,
  scale: 1,
  gravity: 9.81
}

const SettingsContext = createContext();

const applyTheme = (theme) => {
    document.getElementById('root').dataset.theme = theme;
}

export const SettingsContextProvider = ({ children }) => {

    const { session } = UserAuth();
    const [settings, setSettings] = useState(defaultSettings);
    const userId = session?.user?.id;


    useEffect(() => {

        // Fallback to default settings if user is logged out

        if (!userId) {
            setSimulationSettings(defaultSettings);
            applyTheme(defaultSettings);
            return;
        }

        // Use cached theme from local storage

        let cachedTheme = localStorage.getItem(`nsphysics-${userId}-theme`);
        if (cachedTheme) applyTheme(cachedTheme);
        


        // Retrieve the current user's settings from the DB
        
        let cancelled = false;

        supabase.from('user_settings').select('settings').eq('user_id', userId).maybeSingle().then(
            ({ data, error }) => {
                if (cancelled) return;
                if (error) {
                    console.error(error);
                    return;
                }
                const newSettings = data.settings ? data.settings : defaultSettings;
                applyTheme(newSettings.theme);
                setSettings(newSettings);
                setSimulationSettings(newSettings); // exports to physics.js which cannot access state like other components

            }
        )

        return (() => {cancelled = true});
    }, [userId])

    return (
        <SettingsContext.Provider value={{settings, setSettings}}>
            {children}
        </SettingsContext.Provider>
    )
}

export const useSettings = () => {
    return useContext(SettingsContext);
}