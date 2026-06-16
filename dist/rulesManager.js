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
exports.RulesManager = exports.REQUIRED_SECTIONS = exports.ACTIVE_TASK_END = exports.ACTIVE_TASK_BEGIN = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
exports.ACTIVE_TASK_BEGIN = '<!-- ORACLE:ACTIVE_TASK_BEGIN -->';
exports.ACTIVE_TASK_END = '<!-- ORACLE:ACTIVE_TASK_END -->';
exports.REQUIRED_SECTIONS = [
    '## 1. PROJECT IDENTITY',
    '## 2. CODE QUALITY',
    '## 3. ARCHITECTURE RULES',
    '## 4. ORACLE TOOL PROTOCOL',
    '## 5. SECURITY RULES',
    '## 6. SCOPE & DRIFT CONTROL',
    '## 7. VERIFICATION GATES',
    '## 8. COMMUNICATION STYLE',
    '## 9. BUSINESS RULES',
    exports.ACTIVE_TASK_BEGIN,
];
class RulesManager {
    rulesDir;
    constructor(workspaceDir) {
        this.rulesDir = path.join(workspaceDir, '.gemini');
    }
    /**
     * Returns a compact generation prompt to include in MCP tool responses.
     * The currently-running model reads this and writes .gemini/rules.md.
     * References .engine/SPEC.md and .engine/ARCHITECTURE.md by path — does NOT embed content.
     */
    buildGenerationPrompt(ctx) {
        const draftBanner = ctx.isDraft
            ? `\n> ⚠️ DRAFT — SPEC/ARCH là templates trống. Generate rules tối giản bây giờ. Chạy \`update_blueprint\` sau khi brainstorm để generate lại đầy đủ.\n`
            : '';
        const taskSection = ctx.taskId
            ? `**Task:** ${ctx.taskId}`
            : 'Chưa có active task. Chạy \`advance_task\` để bắt đầu.';
        return `
---
⚡ RULES GENERATION REQUIRED

Bạn PHẢI viết \`.gemini/rules.md\` ngay bây giờ bằng skeleton dưới đây.
- Đọc \`.engine/SPEC.md\` và \`.engine/ARCHITECTURE.md\` để lấy context.
- Điền từng placeholder \`[GENERATE: ...]\` bằng nội dung cụ thể cho project này.
- Giữ nguyên section headings và static rules — chỉ điền placeholders.
- Ngôn ngữ mặc định: **Tiếng Việt** (trừ khi SPEC/ARCH rõ ràng là tiếng Anh).

**Project:** ${ctx.projectName} | **Tech Stack:** ${ctx.techStack}

\`\`\`markdown
# ${ctx.projectName} — Gemini Rules
${draftBanner}
## 1. PROJECT IDENTITY
[GENERATE: 2-3 câu mô tả mục đích project và ràng buộc chính từ SPEC.md]

## 2. CODE QUALITY
- SOLID — single responsibility, không có god objects
- Không dùng magic numbers — dùng named constants
- Không dùng \`console.log\` trong production code
- Xử lý lỗi tường minh — không để catch trống
- Tên biến/hàm có nghĩa — không viết tắt

[GENERATE: 3-5 rules đặc thù cho ${ctx.techStack} — naming convention, patterns, linting rules]

## 3. ARCHITECTURE RULES
[GENERATE: 4-6 rules từ ARCHITECTURE.md — folder structure, design patterns, module boundaries, data flow]

## 4. ORACLE TOOL PROTOCOL
- Gọi \`check_status\` trước khi khai báo bất kỳ task nào là done
- Gọi \`advance_task\` (không commit tay) để mark task hoàn thành
- Chỉ sửa files được liệt kê trong instruction của active task
- Muốn đụng file ngoài scope → gọi \`modify_plan\` trước
- Gọi \`revert_task\` nếu workspace bị drift — không tự undo thủ công
- Gọi \`update_blueprint\` khi SPEC hoặc ARCHITECTURE thay đổi đáng kể

## 5. SECURITY RULES
- Không commit secrets, API keys, credentials vào code
- Validate và sanitize tất cả user inputs
- Dùng parameterized queries — không nối chuỗi SQL
- Không dùng \`eval()\` hoặc chạy code động từ user input

[GENERATE: 2-3 security rules đặc thù cho domain/tech stack của project này]

## 6. SCOPE & DRIFT CONTROL
- Instruction của active task = danh sách files được phép sửa
- Sửa file ngoài danh sách = drift → gọi \`check_status\` ngay
- Test files (\`*.test.ts\`, \`*.spec.ts\`) luôn được phép cùng source file tương ứng
- Thư mục \`.engine/\` luôn off-limits trừ khi task nói rõ

[GENERATE: Liệt kê các modules/directories chính và từng module owns gì, dựa trên ARCHITECTURE.md]

## 7. VERIFICATION GATES
Trước khi gọi \`advance_task\`, tất cả điều sau phải pass:
- [ ] Không có TypeScript/lint errors
- [ ] Không có unhandled promise rejections
- [ ] Không còn TODO/FIXME trong files đã sửa

[GENERATE: Các lệnh terminal cụ thể để verify cho ${ctx.techStack}, ví dụ: \`npm run tsc -- --noEmit\`, \`npm test\`]

## 8. COMMUNICATION STYLE
[GENERATE: Ngôn ngữ (Tiếng Việt/English), format response khi báo cáo, mức độ verbose phù hợp với project]

## 9. BUSINESS RULES
[GENERATE: 4-8 business/domain invariants không được vi phạm, lấy trực tiếp từ SPEC.md]

---
${exports.ACTIVE_TASK_BEGIN}
# ACTIVE TASK
[Managed by Oracle — không sửa thủ công]

${taskSection}
${exports.ACTIVE_TASK_END}
\`\`\`
`;
    }
    /**
     * Updates ONLY the ACTIVE TASK section between Oracle delimiters.
     * Preserves the 9 AI-generated sections above unchanged.
     * Falls back gracefully if the file doesn't exist or delimiters are missing.
     */
    updateActiveTaskSection(taskId, taskContent, contextContent = '') {
        if (!fs.existsSync(this.rulesDir)) {
            fs.mkdirSync(this.rulesDir, { recursive: true });
        }
        const rulesPath = path.join(this.rulesDir, 'rules.md');
        const contextBlock = contextContent ? `\n## Context\n${contextContent}` : '';
        const activeBlock = [
            exports.ACTIVE_TASK_BEGIN,
            '# ACTIVE TASK',
            '[Managed by Oracle — không sửa thủ công]',
            '',
            `**Task:** ${taskId}`,
            '',
            taskContent,
            contextBlock,
            exports.ACTIVE_TASK_END,
        ].join('\n');
        if (!fs.existsSync(rulesPath)) {
            // Fallback: rules.md chưa được generate — tạo minimal file với warning
            const fallback = [
                '# Rules',
                '> ⚠️ rules.md chưa được generate đầy đủ. Hãy chạy `update_blueprint` để gen lại.',
                '',
                '---',
                activeBlock,
            ].join('\n');
            fs.writeFileSync(rulesPath, fallback, 'utf8');
            return;
        }
        let content = fs.readFileSync(rulesPath, 'utf8');
        if (content.includes(exports.ACTIVE_TASK_BEGIN) && content.includes(exports.ACTIVE_TASK_END)) {
            // Replace only the content between delimiters
            const beforeBegin = content.substring(0, content.indexOf(exports.ACTIVE_TASK_BEGIN));
            const afterEnd = content.substring(content.indexOf(exports.ACTIVE_TASK_END) + exports.ACTIVE_TASK_END.length);
            content = beforeBegin + activeBlock + afterEnd;
        }
        else {
            // Delimiters not found — append at end (safe fallback)
            content = content.trimEnd() + '\n\n---\n' + activeBlock;
        }
        fs.writeFileSync(rulesPath, content, 'utf8');
    }
    /**
     * Validates that rules.md exists and contains all required sections.
     * Called by check_status to warn if AI generation hasn't happened yet.
     */
    validateRules() {
        const rulesPath = path.join(this.rulesDir, 'rules.md');
        if (!fs.existsSync(rulesPath)) {
            return { valid: false, missingSections: ['rules.md does not exist'], isDraft: false };
        }
        const content = fs.readFileSync(rulesPath, 'utf8');
        const missingSections = exports.REQUIRED_SECTIONS.filter(s => !content.includes(s));
        const isDraft = content.includes('⚠️ DRAFT');
        return { valid: missingSections.length === 0, missingSections, isDraft };
    }
}
exports.RulesManager = RulesManager;
//# sourceMappingURL=rulesManager.js.map