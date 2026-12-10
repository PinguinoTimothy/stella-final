import { describe, expect, it } from 'vitest';
import { can, profileOf, PROFILES } from './permissions';

describe('permissions by profile', () => {
  it('lets the administrator write the campaign and catalogs', () => {
    expect(can(PROFILES.DEV, 'writeCampaign')).toBe(true);
    expect(can(PROFILES.DEV, 'manageCatalogs')).toBe(true);
  });

  it('lets the DM read the campaign and run combat, but not change the campaign', () => {
    expect(can(PROFILES.DM, 'readCampaign')).toBe(true);
    expect(can(PROFILES.DM, 'writeCombat')).toBe(true);
    expect(can(PROFILES.DM, 'writeCampaign')).toBe(false);
    expect(can(PROFILES.DM, 'manageCatalogs')).toBe(false);
  });

  it('gives the player read-only access', () => {
    expect(can(PROFILES.PLAYER, 'readCampaign')).toBe(true);
    expect(can(PROFILES.PLAYER, 'writeCampaign')).toBe(false);
    expect(can(PROFILES.PLAYER, 'writeCombat')).toBe(false);
  });

  it('treats an unknown or inherited mode as the player', () => {
    expect(profileOf('admin')).toBe('player');
    expect(profileOf('toString')).toBe('player');
    expect(can('', 'writeCampaign')).toBe(false);
  });

  it('answers false for a capability that does not exist', () => {
    expect(can(PROFILES.DEV, 'deleteEverything')).toBe(false);
  });
});
