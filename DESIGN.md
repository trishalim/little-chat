# Design

A creator checking automations at their desk during the day needs a quiet, readable light interface. A compact top navigation, narrow labeled forms, and lists grouped in a single card with dividers. Status always has text, not color alone. No illustrations or decorative motion.

## Stack

The admin is a React app (`web/`) built with Vite and Tailwind CSS v4, using shadcn/ui components (`web/components/ui`, New York style, added with the shadcn CLI). Vite builds it into `public/app/` (git-ignored), which Express serves at `/assets/app/`. The server renders only a small HTML shell with the CSRF token in a `<meta>` tag. Error pages and the public privacy pages are plain server HTML styled by the same stylesheet (`.static-page`, `.brand`).

The Content-Security-Policy allows scripts, styles and fonts only from the app itself, so everything is self-hosted. Avoid components that inject `<style>` tags at runtime, such as Radix Dialog's scroll lock or Sonner. Confirmation uses a native `<dialog>` instead.

## Color

Theme tokens are the shadcn CSS variables in `web/styles.css`, light only.

| Token | Value | Use |
| --- | --- | --- |
| `--primary` | `#ed9cff` brand pink | Primary button fill, brand dot |
| `--primary-foreground` | `#111014` | Text on pink (about 9.7:1) |
| `--brand-deep` / `--ring` | `#8a3ba0` | Links, focus ring, current nav item (about 6.5:1 on white) |
| `--accent` | `#f9e3ff` | Hover fill, setup notices |
| `--background` / `--card` | `#fbfafb` / `#ffffff` | Page / cards |
| `--foreground` / `--muted-foreground` | `#1c1a1f` / `#64606a` | Text / secondary text |
| `--input` | `#8e8994` | Field borders (3:1 or more) |
| `--success`, `--destructive` | `#1d6a42`, `#a0414c` | Status badges and alerts, on soft tints |

The pink comes from the Hot Girls Code brand. It is too light for text on white, so never use `--primary` for text or for thin indicators; use `--brand-deep`.

## Type

Inter Variable, self-hosted via `@fontsource-variable/inter`. Page titles 30px semibold; section titles 16px semibold; body 14–16px; help text 13px muted. Inputs use 16px on small screens so iOS doesn't zoom.

## Components

- **Buttons**: `default` (pink) for the one main action on a screen, `outline` for secondary actions, `ghost` for quiet ones (Log out, Dismiss), `destructive` (outlined red) for Disconnect. Default height 40px, large 44px.
- **Status**: `Badge` with `success`, `neutral` or `danger` and a text label ("On", "Draft / paused", "Check Instagram").
- **Notices**: `Alert`. Errors use `role="alert"`; success and info use `role="status"`. Flash messages appear at the top of the next screen.
- **Forms**: label above the field, optional note inline, help text below and linked with `aria-describedby`. Steps of the automation form are numbered cards.

## Layout

Content is up to 1024px wide; forms and setup are up to 672px. On phones the navigation moves to its own row under the brand and Log out, and the action buttons wrap.

## Motion

Only color transitions on hover. They are removed when the user prefers reduced motion.
