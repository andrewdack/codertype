import { formatAccuracy, formatWpm, languageLabel } from "@/lib/format";
import { Section } from "@/components/ui/page-shell";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { languageBreakdown, type ResultRow } from "./stats";

export function LanguageBreakdown({ results }: { results: ResultRow[] }) {
    const rows = languageBreakdown(results);
    return (
        <Section title="languages" id="languages">
            <div className="overflow-hidden rounded-lg">
                <Table caption="results per language">
                    <TableHead>
                        <tr>
                            <TableHeaderCell className="w-[34%] pl-4">language</TableHeaderCell>
                            <TableHeaderCell numeric>tests</TableHeaderCell>
                            <TableHeaderCell numeric>avg wpm</TableHeaderCell>
                            <TableHeaderCell numeric>best wpm</TableHeaderCell>
                            <TableHeaderCell numeric className="hidden pr-4 sm:table-cell">avg acc</TableHeaderCell>
                        </tr>
                    </TableHead>
                    <TableBody>
                        {rows.map((row) => (
                            <TableRow key={row.language}>
                                <TableCell className="truncate pl-4 text-foreground">{languageLabel(row.language)}</TableCell>
                                <TableCell numeric>{row.tests}</TableCell>
                                <TableCell numeric>{formatWpm(row.averageWpm)}</TableCell>
                                <TableCell numeric className="text-vscode-blue">{formatWpm(row.bestWpm)}</TableCell>
                                <TableCell numeric className="hidden pr-4 sm:table-cell">{formatAccuracy(row.averageAccuracy)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </Section>
    );
}
