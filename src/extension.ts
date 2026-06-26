// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

/**
 * Builds the reference for the active editor.
 * With a selection: `@path#L{start}` or `@path#L{start}-{end}`.
 * Without a selection: `@path` (no line numbers).
 * Files inside a workspace get a relative path; files outside (or when there's
 * no workspace) fall back to the absolute path.
 * @returns Formatted string, or undefined if there's no valid file
 */
function getReference(): string | undefined {
	const editor = vscode.window.activeTextEditor;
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

	// Send the reference without executing (false), with a trailing space so the
	// user can immediately type or paste after it on the command line.
	terminal.sendText(`${text} `, false);
	// Reveal and focus the terminal so the user can keep typing there.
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
		if (link.line !== undefined) {
			const pos = new vscode.Position(link.line - 1, 0);
			editor.selection = new vscode.Selection(pos, pos);
			editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter);
		}
	},
};

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext): void {
	const disposable = vscode.commands.registerCommand(
		'vscode-send-to-terminal.sendToTerminal',
		() => {
			const reference = getReference();
			if (reference === undefined) {
				return;
			}
			sendTextToTerminal(reference);
		}
	);

	context.subscriptions.push(
		disposable,
		vscode.window.registerTerminalLinkProvider(referenceLinkProvider)
	);
}

// This method is called when your extension is deactivated
export function deactivate(): void {}
