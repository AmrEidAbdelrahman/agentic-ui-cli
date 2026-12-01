export interface StackFrame {
    fn?: string;
    url: string;
    line: number;
    column: number;
}
/**
 * Parses an element-creation stack (React 19's fiber._debugStack) into the frames
 * between the JSX call and the start of the render. The first frame is
 * normally the component that rendered the element.
 */
export declare function parseStack(stack: string): StackFrame[];
/** Server Component frames, e.g. about://React/Server/file:///…/chunk.js?3 */
export declare function isServerFrame(url: string): boolean;
/** The file:// URL of the compiled server chunk a Server Component frame points at. */
export declare function serverFrameFile(url: string): string;
