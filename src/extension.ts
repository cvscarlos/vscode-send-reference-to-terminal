// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

/**
 * Gets the active file selection and formats it as @path#L{start}-{end}
 * @returns Formatted string or undefined if no valid selection
 */
function getActiveFileSelection(): string | undefined {
	const basePath = getActiveFilePath();
	if (basePath === undefined) {
		return undefined;
	}

	const editor = vscode.window.activeTextEditor;
	if (!editor) {
		return undefined;
	}

	const selection = editor.selection;
	if (selection.isEmpty) {
		vscode.window.showWarningMessage('No text selected');
		return undefined;
	}

	// Convert to 1-based line numbers
	const startLine = selection.start.line + 1;
	const endLine = selection.end.line + 1;

	// Format the string
	if (startLine === endLine) {
		return `${basePath}#L${startLine}`;
	} else {
		return `${basePath}#L${startLine}-${endLine}`;
	}
}

/**
 * Gets the active file's relative path formatted as @path
 * @returns Formatted string or undefined if no valid file
 */
function getActiveFilePath(): string | undefined {
	const editor = vscode.window.activeTextEditor;
	if (!editor) {
		vscode.window.showWarningMessage('No active editor');
		return undefined;
	}

	const document = editor.document;
	const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
	if (!workspaceFolder) {
		vscode.window.showWarningMessage('No workspace folder found');
		return undefined;
	}

	const relativePath = vscode.workspace.asRelativePath(document.uri);
	return `@${relativePath}`;
}

/**
 * Sends text to the active terminal without executing it
 * @param text The text to send to the terminal
 */
function sendTextToTerminal(text: string): void {
	let terminal = vscode.window.activeTerminal;
	if (!terminal) {
		terminal = vscode.window.createTerminal();
	}
	
	// Send text without executing (false parameter is crucial)
	terminal.sendText(text, false);
	terminal.show();
}

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext): void {
	console.log('Send Selection to Terminal extension is now active!');

	// Register the command to send selection to terminal
	const sendSelectionDisposable = vscode.commands.registerCommand(
		'send-selection-to-terminal-extension.sendSelectionToTerminal',
		() => {
			const formattedSelection = getActiveFileSelection();
			if (formattedSelection === undefined) {
				return;
			}
			sendTextToTerminal(formattedSelection);
		}
	);

	// Register the command to send file path to terminal
	const sendFilePathDisposable = vscode.commands.registerCommand(
		'send-selection-to-terminal-extension.sendFilePathToTerminal',
		() => {
			const formattedPath = getActiveFilePath();
			if (formattedPath === undefined) {
				return;
			}
			sendTextToTerminal(formattedPath);
		}
	);

	context.subscriptions.push(sendSelectionDisposable, sendFilePathDisposable);
}

// This method is called when your extension is deactivated
export function deactivate(): void {}
