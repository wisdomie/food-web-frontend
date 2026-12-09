/**
 * User Context
 *
 * Holds the user's profile (health goals, dietary restrictions, allergies,
 * calorie target). There are no accounts: the profile is saved in this
 * browser only.
 */

import React, { createContext, useContext, useState } from 'react';
import { getProfile, saveProfile } from '../lib/storage';

const UserContext = createContext(null);

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

export const UserProvider = ({ children }) => {
  const [profile, setProfile] = useState(() => getProfile());

  const updateProfile = (profileData) => {
    const saved = saveProfile(profileData);
    setProfile(profileData);
    return saved
      ? { success: true, profile: profileData }
      : { success: false, error: 'Your browser blocked saving, so the profile only lasts until you close this tab.' };
  };

  const value = { profile, updateProfile };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export default UserContext;
