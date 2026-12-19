"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadConfig = loadConfig;
const core = __importStar(require("@actions/core"));
function loadConfig() {
    const modelInput = core.getInput('model', { required: false }) || 'gpt-4-turbo';
    const validModels = ['gpt-4', 'gpt-4-turbo', 'claude-3-opus', 'claude-3-sonnet'];
    const model = validModels.includes(modelInput) ? modelInput : 'gpt-4-turbo';
    return {
        model: model,
        apiKey: core.getInput('api-key', { required: true }),
        apiBaseUrl: core.getInput('api-base-url', { required: false }) || undefined,
        maxTokens: parseInt(core.getInput('max-tokens', { required: false }) || '4000', 10),
        temperature: parseFloat(core.getInput('temperature', { required: false }) || '0.1'),
        reviewTone: (core.getInput('review-tone', { required: false }) || 'balanced'),
        focusAreas: core.getInput('focus-areas', { required: false })
            .split(',')
            .map(s => s.trim())
            .filter(Boolean),
        ignorePatterns: core.getInput('ignore-patterns', { required: false })
            .split(',')
            .map(s => s.trim())
            .filter(Boolean),
        maxFilesPerReview: parseInt(core.getInput('max-files-per-review', { required: false }) || '20', 10),
        maxDiffLines: parseInt(core.getInput('max-diff-lines', { required: false }) || '3000', 10),
        postInlineComments: core.getBooleanInput('post-inline-comments'),
        postSummaryComment: core.getBooleanInput('post-summary-comment'),
        requireApproval: core.getBooleanInput('require-approval'),
    };
}
//# sourceMappingURL=config.js.map