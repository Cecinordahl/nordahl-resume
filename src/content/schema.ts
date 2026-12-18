import { z } from "zod";

const yearMonth = z.string().regex(/^\d{4}-\d{2}$/, "must be formatted YYYY-MM");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be formatted YYYY-MM-DD");
const nonEmpty = z.string().min(1, "must not be empty");

export const ProjectPhaseSchema = z.object({
    name: nonEmpty,
    dateRange: nonEmpty,
    description: nonEmpty,
    bullets: z.array(nonEmpty).optional(),
    sourceUrl: z.string().url().optional(),
    sourceLabel: nonEmpty.optional(),
});
export type ProjectPhase = z.infer<typeof ProjectPhaseSchema>;

export const WorkItemSchema = z.object({
    slug: nonEmpty,
    company: nonEmpty,
    location: nonEmpty,
    // One or more roles held at this workplace, shown "A · B · C" (one per line on phones).
    roles: z.array(nonEmpty).min(1),
    dateRange: nonEmpty,
    startDate: yearMonth,
    endDate: yearMonth.optional(),
    summary: nonEmpty,
    impactBullets: z.array(nonEmpty).min(1),
    project: z.object({
        name: nonEmpty,
        description: nonEmpty,
        // Either a flat list of bullets, or (for a project with distinct chronological
        // phases, like a long-running client engagement) a `phases` breakdown instead.
        bullets: z.array(nonEmpty).optional(),
        phases: z.array(ProjectPhaseSchema).optional(),
        tech: z.array(nonEmpty).min(1),
        techLabel: nonEmpty.optional(),
        sourceUrl: z.string().url().optional(),
        sourceLabel: nonEmpty.optional(),
    }),
});
export type WorkItem = z.infer<typeof WorkItemSchema>;

export const EducationCourseSchema = z.object({
    name: nonEmpty,
    term: nonEmpty,
    url: z.string().url().optional(),
});
export type EducationCourse = z.infer<typeof EducationCourseSchema>;

export const EducationItemSchema = z.object({
    institution: nonEmpty,
    program: nonEmpty,
    dateRange: nonEmpty,
    startDate: yearMonth,
    details: z.array(nonEmpty).optional(),
    courses: z.array(EducationCourseSchema).optional(),
    note: nonEmpty.optional(),
    // External pages about the program (e.g. program overview, degree requirements).
    links: z.array(z.object({ label: nonEmpty, url: z.string().url() })).optional(),
});
export type EducationItem = z.infer<typeof EducationItemSchema>;

export const CertificationSchema = z.object({
    name: nonEmpty,
    issuer: nonEmpty,
    issued: nonEmpty,
    issuedDate: yearMonth,
    badgeImage: nonEmpty.optional(),
    credentialUrl: z.string().url().optional(),
});
export type Certification = z.infer<typeof CertificationSchema>;

export const ProjectDetailsSchema = z.object({
    summary: nonEmpty.optional(),
    highlights: z.array(nonEmpty).min(1),
    challenges: z.array(nonEmpty).optional(),
});
export type ProjectDetails = z.infer<typeof ProjectDetailsSchema>;

export const ProjectSchema = z.object({
    name: nonEmpty,
    tagline: nonEmpty,
    status: z.enum(["Planned", "In progress", "Beta", "Live"]),
    githubUrl: z.string().url().optional(),
    // Shows a "Private repo" tag instead of a GitHub link. Set manualDates too, since dates can't be fetched.
    privateRepo: z.boolean().optional(),
    liveUrl: z.string().url().optional(),
    tags: z.array(nonEmpty).min(1),
    images: z.array(nonEmpty).optional(),
    details: ProjectDetailsSchema.optional(),
    // For projects whose dates can't be auto-fetched from GitHub (no repo, or a private one).
    manualDates: z.object({ createdAt: isoDate, pushedAt: isoDate }).optional(),
}).refine((p) => !(p.privateRepo && p.githubUrl), {
    message: "a private repo can't have a githubUrl, visitors would get a 404",
    path: ["githubUrl"],
});
export type Project = z.infer<typeof ProjectSchema>;

export function parseContent<T>(schema: z.ZodType<T>, data: unknown[], sourceLabel: string): T[] {
    const result = z.array(schema).safeParse(data);
    if (!result.success) {
        const details = result.error.issues
            .map((issue) => `  [${issue.path.join(".")}] ${issue.message}`)
            .join("\n");
        throw new Error(`Invalid content in ${sourceLabel}:\n${details}`);
    }
    return result.data;
}

export function assertUnique(values: string[], field: string, sourceLabel: string) {
    const seen = new Set<string>();
    for (const value of values) {
        if (seen.has(value)) {
            throw new Error(`Duplicate ${field} "${value}" in ${sourceLabel}`);
        }
        seen.add(value);
    }
}

export function sortByStartDateDesc<T extends { startDate: string }>(items: T[]): T[] {
    return [...items].sort((a, b) => (a.startDate < b.startDate ? 1 : a.startDate > b.startDate ? -1 : 0));
}

export const BookSchema = z.object({
    slug: nonEmpty,
    title: nonEmpty,
    author: nonEmpty,
    recommended: z.boolean().optional(),
    // "cover" stands the book face-out on the shelf; "spine" (default) shelves it spine-out.
    face: z.enum(["cover", "spine"]).optional(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a hex color like #1f3a5f"),
    coverImage: nonEmpty.optional(),
    year: z.number().int().optional(),
    blurb: nonEmpty,
    // Curated collections the book belongs to, e.g. "Craft books with a story feel". Shown as extra filters.
    categories: z.array(nonEmpty).optional(),
    // Your own thoughts, in Markdown. Shown as "My notes" in the details view.
    notes: nonEmpty.optional(),
    // Slug of a related note under /notes.
    relatedNote: nonEmpty.optional(),
    url: z.string().url().optional(),
    // Spotify episode links (open.spotify.com/episode/...), shown as embedded players.
    podcastEpisodes: z
        .array(z.string().regex(/^https:\/\/open\.spotify\.com\/episode\/[A-Za-z0-9]+/, "must be a Spotify episode link"))
        .optional(),
    deepstashUrl: z.string().url().optional(),
});
export type Book = z.infer<typeof BookSchema>;
