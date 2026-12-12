import { defineConfig } from "cypress";
import vue from "@vitejs/plugin-vue";
import htmlvalidate from "cypress-html-validate/plugin";

export default defineConfig({
    e2e: {
        baseUrl: "http://localhost:8080",
        setupNodeEvents(on) {
            htmlvalidate.install(on, {
                rules: {
                    "require-sri": ["error", { target: "crossorigin" }],
                    /* temporary: aria-expanded on code panel <div>, fixed in #139 */
                    "aria-allowed-attr": "off",
                },
            });
        },
    },
    component: {
        /* kept out of src/ so the library tsconfig (jest types) and vue-tsc build don't pick them up */
        specPattern: "cypress/component/**/*.cy.ts",
        devServer: {
            framework: "vue",
            bundler: "vite",
            viteConfig: {
                plugins: [vue()],
                resolve: {
                    /* LiveVueCode compiles templates at runtime */
                    alias: { vue: "vue/dist/vue.esm-bundler.js" },
                },
            },
        },
        setupNodeEvents(on) {
            htmlvalidate.install(on, {
                rules: {
                    "require-sri": ["error", { target: "crossorigin" }],
                    /* temporary: aria-expanded on code panel <div>, fixed in #139 */
                    "aria-allowed-attr": "off",
                },
            });
        },
    },
});
