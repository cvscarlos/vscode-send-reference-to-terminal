import * as vscode from 'vscode';

// Last editor that held focus. activeTextEditor is undefined while the terminal
// is focused, so we remember this to let the command work from the terminal too.
let lastActiveEditor: vscode.TextEditor | undefined = vscode.window.activeTextEditor;

/**
 * Builds the reference for the active (or last active) editor:
 * `@path#L{start}-{end}` with a selection, `@path` without one.
 * @returns the reference, or undefined when there's no editor
 */
function getReference(): string | undefined {
	const editor = vscode.window.activeTextEditor ?? lastActiveEditor;
	if (!editor) {
		vscode.window.showWarningMessage('No active editor');
		return undefined;
	}

	const document = editor.document;
	// asRelativePath returns the absolute path when the file isn't under any
	// workspace folder, so this works both inside and outside the workspace.
	const path = `@${vscode.workspace.asRelativePath(document.uri)}`;

	const selection = editor.selection;
	if (selection.isEmpty) {
		return path;
	}

	// Convert to 1-based line numbers
	const startLine = selection.start.line + 1;
	const endLine = selection.end.line + 1;

	return startLine === endLine ? `${path}#L${startLine}` : `${path}#L${startLine}-${endLine}`;
}

/**
 * Sends text to the terminal without executing it. Targets the most recently
 * used terminal (the one you last focused), falling back to the newest open
 * terminal, then creating one if none exist.
 * @param text The text to send to the terminal
 */
function sendTextToTerminal(text: string): void {
	const terminal =
		vscode.window.activeTerminal ??
		vscode.window.terminals.at(-1) ??
		vscode.window.createTerminal();

	// Trailing space lets the user keep typing after the reference; false = don't run it.
	terminal.sendText(`${text} `, false);
	terminal.show();
}

// Matches the references this extension prints, e.g. `@src/extension.ts#L10-20`
// or `@src/extension.ts`. Group 1 = path, group 2 = (optional) start line.
const REFERENCE_PATTERN = /@([^\s#]+)(?:#L(\d+)(?:-\d+)?)?/g;

interface ReferenceLink extends vscode.TerminalLink {
	path: string;
	line?: number;
}

/**
 * Makes the `@path#L..` references clickable in the terminal: clicking one opens
 * the file at the referenced line, so the send-to-terminal round-trip is two-way.
 */
const referenceLinkProvider: vscode.TerminalLinkProvider<ReferenceLink> = {
	provideTerminalLinks(context) {
		const links: ReferenceLink[] = [];
		for (const match of context.line.matchAll(REFERENCE_PATTERN)) {
			links.push({
				startIndex: match.index,
				length: match[0].length,
				tooltip: 'Open file',
				path: match[1],
				line: match[2] ? Number(match[2]) : undefined,
			});
		}
		return links;
	},
	async handleTerminalLink(link) {
		const folders = vscode.workspace.workspaceFolders;
		const isAbsolute = link.path.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(link.path);
		// ponytail: relative refs resolve against the first workspace root — fine
		// for single-root, may pick the wrong folder in a multi-root workspace.
		const uri = isAbsolute
			? vscode.Uri.file(link.path)
			: folders?.length
				? vscode.Uri.joinPath(folders[0].uri, link.path)
				: undefined;
		if (!uri) {
			return;
		}

		const editor = await vscode.window.showTextDocument(uri);
		if (link.line === undefined) {
			return;
		}

		const pos = new vscode.Position(link.line - 1, 0);
		editor.selection = new vscode.Selection(pos, pos);
		editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter);
	},
};

export function activate(context: vscode.ExtensionContext): void {
	const disposable = vscode.commands.registerCommand(
		'send-reference-to-terminal.sendToTerminal',
		() => {
			const reference = getReference();
			if (reference === undefined) {
				return;
			}
			sendTextToTerminal(reference);
		}
	);

	const editorTracker = vscode.window.onDidChangeActiveTextEditor((editor) => {
		if (editor) {
			lastActiveEditor = editor;
		}
	});

	context.subscriptions.push(
		disposable,
		editorTracker,
		vscode.window.registerTerminalLinkProvider(referenceLinkProvider)
	);
}

export function deactivate(): void {}
