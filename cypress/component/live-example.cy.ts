import { defineComponent } from "vue";
import LiveExample from "../../src/LiveExample.vue";

const toggle = ".live-example__code-toggle button";
const panel = ".live-example__code-toggle + div";
const code = `${panel} pre`;

const HelloWorld = defineComponent({
    template: /* HTML */ `<p class="hello-world">Hello World!</p>`,
});

function waitForAnimation(): void {
    cy.get(panel).should(($el) => {
        const [element] = $el;
        expect(element.style.overflow).to.equal("");
        expect(element.getAnimations()).to.have.length(0);
        expect($el).not.to.have.class("expanding");
        expect($el).not.to.have.class("collapsing");
    });
}

/**
 * Opt-in: animations started after this call are created paused and only
 * finish when `resolveAnimations()` is called.
 */
function holdAnimations(): void {
    cy.window().then((win) => {
        const stub = cy.stub(win.Element.prototype, "animate");
        const animate = stub.wrappedMethod as Element["animate"];
        stub.callsFake(function (
            this: Element,
            ...args: Parameters<Element["animate"]>
        ) {
            const animation = animate.apply(this, args);
            animation.pause();
            return animation;
        });
    });
}

function resolveAnimations(): void {
    cy.document().then((doc) => {
        const animations = doc.getAnimations();
        for (const animation of animations) {
            animation.finish();
        }
    });
}

function expectCollapsed(): void {
    waitForAnimation();
    cy.get(toggle).should("have.attr", "aria-expanded", "false");
    cy.get(toggle).should("contain.text", "Visa kod");
    cy.get(panel).should("not.be.visible");
}

function expectExpanded(): void {
    waitForAnimation();
    cy.get(toggle).should("have.attr", "aria-expanded", "true");
    cy.get(toggle).should("contain.text", "Dölj kod");
    cy.get(panel).should("be.visible");
    cy.get(code).should("be.visible");
}

function setReducedMotion(enabled: boolean): Cypress.Chainable<unknown> {
    const features = enabled
        ? [{ name: "prefers-reduced-motion", value: "reduce" }]
        : [];
    return cy.wrap(
        Cypress.automation("remote:debugger:protocol", {
            command: "Emulation.setEmulatedMedia",
            params: { features },
        }),
    );
}

describe("LiveExample", () => {
    it("should render html example", () => {
        cy.mount(LiveExample, {
            props: {
                template: /* HTML */ `<p class="html-example">Lorem ipsum</p>`,
            },
        });
        cy.get(".live-example__example .html-example").should(
            "contain.text",
            "Lorem ipsum",
        );
        cy.get(`${panel} input[type="radio"]`).should("have.length", 1);
        cy.get(code).should("contain.text", "Lorem ipsum");
        expectCollapsed();
        cy.htmlvalidate();
    });

    it("should expand and collapse sourcecode", () => {
        cy.mount(LiveExample, {
            props: { template: /* HTML */ `<p>Lorem ipsum</p>` },
        });
        expectCollapsed();
        cy.htmlvalidate();

        cy.get(toggle).click();
        expectExpanded();
        cy.htmlvalidate();

        cy.get(toggle).click();
        expectCollapsed();
        cy.htmlvalidate();

        cy.get(toggle).click();
        expectExpanded();
        cy.htmlvalidate();
    });

    it("should be in transitional state until animation finishes", () => {
        cy.mount(LiveExample, {
            props: { template: /* HTML */ `<p>Lorem ipsum</p>` },
        });
        holdAnimations();

        cy.get(toggle).click();
        cy.get(toggle).should("have.attr", "aria-expanded", "true");
        cy.get(panel).should("have.class", "expanding");
        cy.htmlvalidate();
        resolveAnimations();
        expectExpanded();
        cy.htmlvalidate();

        cy.get(toggle).click();
        cy.get(toggle).should("have.attr", "aria-expanded", "false");
        cy.get(panel).should("have.class", "collapsing");
        cy.get(panel).should("be.visible");
        cy.htmlvalidate();
        resolveAnimations();
        expectCollapsed();
        cy.htmlvalidate();
    });

    it("should handle toggling while expanding", () => {
        cy.mount(LiveExample, {
            props: { template: /* HTML */ `<p>Lorem ipsum</p>` },
        });
        holdAnimations();
        cy.get(toggle).click();
        cy.get(panel).should("have.class", "expanding");
        cy.get(toggle).click();
        cy.get(panel).should("have.class", "collapsing");
        cy.get(panel).should("not.have.class", "expanding");
        resolveAnimations();
        expectCollapsed();
        cy.htmlvalidate();
    });

    it("should handle toggling while collapsing", () => {
        cy.mount(LiveExample, {
            props: { template: /* HTML */ `<p>Lorem ipsum</p>` },
        });
        holdAnimations();
        cy.get(toggle).click();
        resolveAnimations();
        expectExpanded();
        cy.get(toggle).click();
        cy.get(panel).should("have.class", "collapsing");
        cy.get(toggle).click();
        cy.get(panel).should("have.class", "expanding");
        cy.get(panel).should("not.have.class", "collapsing");
        resolveAnimations();
        expectExpanded();
        cy.htmlvalidate();
    });

    it("should render vue example with components, data and methods", () => {
        cy.mount(LiveExample, {
            props: {
                template: /* HTML */ `
                    <div>
                        <hello-world></hello-world>
                        <p class="message">{{ message }}</p>
                        <button type="button" class="update" @click="onClick">
                            Update
                        </button>
                    </div>
                `,
                components: { HelloWorld },
                livedata: { message: "Initial" },
                livemethods: {
                    onClick(this: { message: string }) {
                        this.message = "Updated";
                    },
                },
            },
        });
        cy.get(".live-example__example .hello-world").should(
            "contain.text",
            "Hello World!",
        );
        cy.get(".live-example__example .message").should(
            "contain.text",
            "Initial",
        );
        cy.get(".live-example__example .update").click();
        cy.get(".live-example__example .message").should(
            "contain.text",
            "Updated",
        );
        cy.htmlvalidate();
    });

    it("should switch between vue and html sourcecode", () => {
        cy.mount(LiveExample, {
            props: {
                template: /* HTML */ `<hello-world></hello-world>`,
                components: { HelloWorld },
            },
        });
        cy.get(toggle).click();
        expectExpanded();
        cy.get(`${panel} input[type="radio"]`).should("have.length", 2);
        cy.get(`${panel} input[value="original"]`).should("be.checked");
        cy.get(code).should("contain.text", "<hello-world></hello-world>");
        cy.htmlvalidate();

        cy.get(`${panel} label`).contains("HTML").click();
        cy.get(`${panel} input[value="rendered"]`).should("be.checked");
        cy.get(code).should(
            "contain.text",
            '<p class="hello-world">Hello World!</p>',
        );
        cy.htmlvalidate();

        cy.get(`${panel} label`).contains("Vue").click();
        cy.get(`${panel} input[value="original"]`).should("be.checked");
        cy.get(code).should("contain.text", "<hello-world></hello-world>");
        cy.htmlvalidate();
    });

    it("should use explicit language", () => {
        cy.mount(LiveExample, {
            props: {
                language: "html",
                template: /* HTML */ `<hello-world></hello-world>`,
                components: { HelloWorld },
            },
        });
        cy.get(".live-example__example .hello-world").should("not.exist");
        cy.get(`${panel} input[type="radio"]`).should("have.length", 1);
        cy.htmlvalidate();
    });

    it("should use language from parent element", () => {
        const Wrapper = defineComponent({
            components: { LiveExample },
            data() {
                return {
                    template: /* HTML */ `<p class="from-parent">
                        {{ 1 + 1 }}
                    </p>`,
                };
            },
            template: /* HTML */ `
                <div data-language="vue">
                    <live-example :template="template"></live-example>
                </div>
            `,
        });
        cy.mount(Wrapper);
        cy.get(".live-example__example .from-parent").should("have.text", "2");
        cy.get(`${panel} input[type="radio"]`).should("have.length", 2);
        cy.htmlvalidate();
    });

    it("should show error for unknown language", () => {
        const Wrapper = defineComponent({
            components: { LiveExample },
            template: /* HTML */ `
                <div data-language="unknown">
                    <live-example template="<p>Lorem ipsum</p>"></live-example>
                </div>
            `,
        });
        cy.mount(Wrapper);
        cy.get(".live-example__example").should(
            "contain.text",
            "Unknown language, cannot render example",
        );
        cy.htmlvalidate();
    });

    it("should support single column layout", () => {
        cy.mount(LiveExample, {
            props: {
                template: /* HTML */ `<p>Lorem ipsum</p>`,
                forceSingleColumn: true,
            },
        });
        cy.get(".live-example__container").should(
            "have.class",
            "live-example__container--single-column",
        );
        cy.htmlvalidate();
    });

    it("should render controls slot", () => {
        cy.mount(LiveExample, {
            props: { template: /* HTML */ `<p>Lorem ipsum</p>` },
            slots: {
                default: /* HTML */ `
                    <label for="control">Control</label>
                    <input id="control" type="text" class="my-control" />
                `,
            },
        });
        cy.get(".live-example__controls .my-control").should("exist");
        cy.htmlvalidate();
    });

    it("should update when template changes", () => {
        cy.mount(LiveExample, {
            props: { template: /* HTML */ `<p class="example">Before</p>` },
        }).then(({ wrapper }) => {
            cy.get(toggle).click();
            expectExpanded();
            cy.get(code).should("contain.text", "Before");
            cy.then(() =>
                wrapper.setProps({
                    template: /* HTML */ `<p class="example">After</p>`,
                }),
            );
        });
        cy.get(".live-example__example .example").should("have.text", "After");
        cy.get(code).should("contain.text", "After");
        cy.get(code).should("not.contain.text", "Before");
        cy.get(toggle)
            .invoke("attr", "aria-controls")
            .then((id) => {
                cy.get(panel).should("have.id", String(id));
            });
        cy.htmlvalidate();
    });

    describe("with reduced motion", () => {
        before(() => {
            setReducedMotion(true);
        });

        after(() => {
            setReducedMotion(false);
        });

        it("should expand and collapse without animation", () => {
            cy.mount(LiveExample, {
                props: { template: /* HTML */ `<p>Lorem ipsum</p>` },
            });
            expectCollapsed();
            cy.htmlvalidate();

            cy.get(toggle).click();
            cy.get(panel).should("not.have.class", "expanding");
            expectExpanded();
            cy.htmlvalidate();

            cy.get(toggle).click();
            cy.get(panel).should("not.have.class", "collapsing");
            expectCollapsed();
            cy.htmlvalidate();
        });
    });
});
