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

	context.subscriptions.push(disposable);
}

// This method is called when your extension is deactivated
export function deactivate(): void {}
