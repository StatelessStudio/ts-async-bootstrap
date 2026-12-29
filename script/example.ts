/* eslint-disable no-console */
import { Bootstrap } from '../src';

export class AppBootstrap extends Bootstrap {
	override register = async () => {
		console.log('Registering...');
	};

	override teardown = async () => {
		console.log('Teardown...');
	};
}

const app = new AppBootstrap();
app.boot(() => {
	setInterval(() => console.log('.'), 1000);
	setTimeout(() => app.exit(), 5000);
});
