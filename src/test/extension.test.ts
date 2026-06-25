import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Send Selection to Terminal', () => {
	test('registers the contributed command', async () => {
		const commands = await vscode.commands.getCommands(true);
		assert.ok(
			commands.includes('vscode-send-to-terminal.sendToTerminal'),
			'sendToTerminal command should be registered'
		);
	});
});
