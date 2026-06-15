"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorFixer = void 0;
class ErrorFixer {
    async translateAndFix(errorStack) {
        // Extract all "filename.ext:line" patterns from the stack trace
        // Matches patterns like "watcher.ts:20", "controller.ts:45:5"
        const fileMatches = errorStack.match(/([A-Za-z0-9_.-]+\.[a-z]+):(\d+)/g);
        if (!fileMatches || fileMatches.length === 0) {
            return `Lỗi hệ thống: Không xác định được vị trí lỗi. Chi tiết: ${errorStack.split('\n')[0]}`;
        }
        // Deduplicate and format file locations
        const uniqueLocations = Array.from(new Set(fileMatches));
        const locationStr = uniqueLocations.join(', ');
        return `Lỗi hệ thống: Chương trình bị lỗi tại ${locationStr}. Hãy kiểm tra các biến có bị null hoặc undefined không.`;
    }
}
exports.ErrorFixer = ErrorFixer;
//# sourceMappingURL=fixer.js.map