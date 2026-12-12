import "cypress-html-validate/commands";
import { mount } from "cypress/vue";
import "../../main.scss";

declare global {
    /* eslint-disable-next-line @typescript-eslint/no-namespace -- cypress uses namespace for custom commands */
    namespace Cypress {
        interface Chainable {
            mount: typeof mount;
        }
    }
}

Cypress.Commands.add("mount", mount);
