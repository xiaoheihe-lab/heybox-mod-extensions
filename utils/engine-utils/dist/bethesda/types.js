export function createBethesdaModTypeIds(steamAppId) {
    const prefix = String(steamAppId);
    return {
        fomod: `${prefix}-fomod`,
        scriptExtender: `${prefix}-script-extender`,
        enb: `${prefix}-enb`,
        rootInjector: `${prefix}-root-injector`,
        xsePlugin: `${prefix}-xse-plugin`,
        data: `${prefix}-data`,
        root: `${prefix}-root`,
    };
}
