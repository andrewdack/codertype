import type { Metadata } from "next";
import { Kbd } from "@/components/ui/kbd";
import { PageHeader, PageShell, Section } from "@/components/ui/page-shell";
import { TextLink } from "@/components/ui/text-link";
import { LABELS, LANGUAGES } from "@/lib/languages";

export const metadata: Metadata = {
    title: "about",
    description: "what codertype is, how wpm and accuracy are computed, and the keyboard shortcuts.",
};

const STATS = [
    ["wpm", "correct characters per minute divided by 5. it is raw wpm scaled by accuracy, and drops to 0 when accuracy is under 50%."],
    ["raw", "every typed character per minute divided by 5, correct or not."],
    ["acc", "the share of keystrokes that matched the code. a corrected mistake still counts as an error."],
    ["characters", "correct / incorrect / uncorrected. uncorrected is how many characters were still wrong when the test ended."],
    ["consistency", "how steady your per-second speed was, from the coefficient of variation of raw wpm. 100% means perfectly even."],
    ["time", "test duration, with afk seconds (no new characters) when there were any."],
] as const;

const KEYBINDS: { keys: string[][]; action: string }[] = [
    { keys: [["tab"]], action: "restart the test (or tab + enter when quick restart is off; change it in settings)" },
    { keys: [["enter"]], action: "next test, from the results screen" },
    { keys: [["esc"], ["ctrl", "shift", "p"]], action: "open the command palette: languages, modes, themes, pages" },
    { keys: [["any key"]], action: "focus the code when it lost focus" },
];

function Definition({ term, children }: { term: string; children: React.ReactNode }) {
    return (
        <div className="grid gap-1 sm:grid-cols-[8rem_1fr] sm:gap-4">
            <dt className="text-sm text-vscode-blue">{term}</dt>
            <dd className="text-sm text-muted-foreground">{children}</dd>
        </div>
    );
}

export default function AboutPage() {
    return (
        <PageShell>
            <PageHeader title="about" subtitle="minimalist typing practice for programmers" />

            <Section className="max-w-2xl" title="what it is">
                <p className="text-sm leading-relaxed text-muted-foreground">
                    codertype is a typing test for code. instead of random words you type real snippets, with
                    brackets, operators, indentation and newlines, so you get faster at the keys you actually use
                    when programming. pick a language and a time or length, start typing, and see your results
                    when you finish.
                </p>
            </Section>

            <Section className="max-w-2xl" title="typing code">
                <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-muted-foreground marker:text-faint">
                    <li>leading indentation is filled in for you after a newline, so it never counts as typed characters.</li>
                    <li>at the end of a line only <Kbd>enter</Kbd> moves on. any other key there is an error and the caret stays put.</li>
                    <li>backspace can’t go back to a previous line once you’ve moved to the next one.</li>
                    <li>with auto-close brackets on, the closing bracket is typed for you once you reach it.</li>
                </ul>
            </Section>

            <Section className="max-w-2xl" title="stats">
                <dl className="flex flex-col gap-3">
                    {STATS.map(([term, description]) => (
                        <Definition key={term} term={term}>{description}</Definition>
                    ))}
                </dl>
                <p className="text-sm text-muted-foreground">
                    results under 50% accuracy, shorter than a second, or mostly afk are marked invalid and not
                    saved to the leaderboard.
                </p>
            </Section>

            <Section className="max-w-2xl" title="languages">
                <ul className="flex flex-wrap gap-2">
                    {LANGUAGES.map((language) => (
                        <li key={language} className="rounded-md bg-card px-3 py-1.5 text-sm text-foreground">
                            {LABELS[language]}
                        </li>
                    ))}
                </ul>
            </Section>

            <Section className="max-w-2xl" title="keybinds" id="keybinds">
                <dl className="flex flex-col gap-3">
                    {KEYBINDS.map(({ keys, action }) => (
                        <div key={action} className="grid gap-1 sm:grid-cols-[12rem_1fr] sm:gap-4">
                            <dt className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                {keys.map((combo, i) => (
                                    <span key={combo.join("+")} className="flex items-center gap-1.5">
                                        {i > 0 && <span>or</span>}
                                        {combo.map((key, j) => (
                                            <span key={key} className="flex items-center gap-1.5">
                                                {j > 0 && <span>+</span>}
                                                <Kbd>{key}</Kbd>
                                            </span>
                                        ))}
                                    </span>
                                ))}
                            </dt>
                            <dd className="text-sm text-muted-foreground">{action}</dd>
                        </div>
                    ))}
                </dl>
            </Section>

            <Section className="max-w-2xl" title="privacy" id="privacy">
                <p className="text-sm leading-relaxed text-muted-foreground">
                    an account stores your email and the results you finish while signed in (wpm, accuracy,
                    language, mode, duration). your username and best results are shown on the public leaderboard.
                    settings stay in your browser. without an account nothing leaves your browser.
                </p>
            </Section>

            <Section className="max-w-2xl" title="contact">
                <p className="text-sm leading-relaxed text-muted-foreground">
                    found a bug or want a language or snippet added? open an issue on{" "}
                    <TextLink href="https://github.com/andrewdack/codertype/issues" target="_blank" rel="noreferrer">github</TextLink>{" "}
                    or email <TextLink href="mailto:dackcodes@gmail.com">dackcodes@gmail.com</TextLink>.
                </p>
            </Section>
        </PageShell>
    );
}
