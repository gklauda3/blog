import type { InjectionKey } from 'vue'

/**
 * Shared by the images of the first post on the screen: the first of them
 * claims it and is loaded at once, the others stay lazy.
 */
export const LEAD_IMAGE: InjectionKey<{ claimed: boolean }> = Symbol('lead-image')
