export const validWorkspace = (value?:string): value is string => !!value && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(value)
