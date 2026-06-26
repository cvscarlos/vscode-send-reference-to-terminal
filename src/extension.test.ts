import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Send Reference to Terminal', () => {
	test('registers the contributed command', async () => {
		const commands = await vscode.commands.getCommands(true);
		assert.ok(
			commands.includes('send-reference-to-terminal.sendToTerminal'),
			'sendToTerminal command should be registered'
		);
	});
});
