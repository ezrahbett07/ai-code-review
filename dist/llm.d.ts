import { ReviewConfig } from './config';
import { PRContext } from './github';
export interface ReviewResult {
    summary: string;
    inlineComments: Array<{
        path: string;
        line: number;
        body: string;
        severity: 'info' | 'warning' | 'error';
        suggestion?: string;
    }>;
    overallScore: number;
    requiresChanges: boolean;
}
export declare function buildPrompt(config: ReviewConfig, context: PRContext): string;
export declare function truncateDiff(patch: string, maxLines: number): string;
export declare function reviewCode(config: ReviewConfig, context: PRContext): Promise<ReviewResult>;
//# sourceMappingURL=llm.d.ts.map