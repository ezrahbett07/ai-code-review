export interface ReviewConfig {
    model: 'gpt-4' | 'gpt-4-turbo' | 'claude-3-opus' | 'claude-3-sonnet';
    apiKey: string;
    apiBaseUrl?: string;
    maxTokens: number;
    temperature: number;
    reviewTone: 'strict' | 'balanced' | 'encouraging';
    focusAreas: string[];
    ignorePatterns: string[];
    maxFilesPerReview: number;
    maxDiffLines: number;
    postInlineComments: boolean;
    postSummaryComment: boolean;
    requireApproval: boolean;
}
export declare function loadConfig(): ReviewConfig;
//# sourceMappingURL=config.d.ts.map