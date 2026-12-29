import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	BootstrapOptions,
	bootstrap,
	bootstrapPromise,
	defaultOptions,
} from '../../src';

function waitForBootstrap(options: BootstrapOptions): Promise<void> {
	return new Promise((resolve, reject) => {
		bootstrap({
			...options,
			onFinally: () =>
				Promise.resolve()
					.then(() => options.onFinally?.())
					.then(() => resolve(), reject),
		});
	});
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('BootstrapOptions', () => {
	it('accepts a register function', () => {
		const options: Partial<BootstrapOptions> = {
			register: async () => {},
		};

		expect(options.register).toBeDefined();
	});

	it('accepts a run function', () => {
		const options: Partial<BootstrapOptions> = {
			run: async () => {},
		};

		expect(options.run).toBeDefined();
	});

	it('accepts an option to exit after completion', () => {
		const options: Partial<BootstrapOptions> = {
			shouldExitOnError: true,
		};

		expect(options.shouldExitOnError).toBe(true);
	});

	it('accepts an error callback', () => {
		const options: Partial<BootstrapOptions> = {
			errorHandler: async () => {},
		};

		expect(options.errorHandler).toBeDefined();
	});
});

describe('bootstrap', () => {
	it('runs and awaits the register function', async () => {
		let registered = false;
		let registeredAtRun = false;
		const run = vi.fn(() => {
			registeredAtRun = registered;
		});

		await waitForBootstrap({
			shouldExitOnError: false,
			register: () =>
				new Promise<void>((resolve) => {
					setTimeout(() => {
						registered = true;
						resolve();
					}, 10);
				}),
			run,
		});

		expect(run).toHaveBeenCalledOnce();
		expect(registeredAtRun).toBe(true);
	});

	it('runs the error handler if an error is thrown from register()', async () => {
		const error = new Error('test');
		const run = vi.fn();
		const errorHandler = vi.fn();

		await waitForBootstrap({
			shouldExitOnError: false,
			register: async () => {
				throw error;
			},
			run,
			errorHandler,
		});

		expect(errorHandler).toHaveBeenCalledExactlyOnceWith(error);
		expect(run).not.toHaveBeenCalled();
	});

	it('runs the error handler if an error is thrown from run()', async () => {
		const error = new Error('test');
		const errorHandler = vi.fn();

		await waitForBootstrap({
			shouldExitOnError: false,
			register: async () => {},
			run: async () => {
				throw error;
			},
			errorHandler,
		});

		expect(errorHandler).toHaveBeenCalledExactlyOnceWith(error);
	});

	it('can run without a register function', async () => {
		const run = vi.fn();

		await waitForBootstrap({
			shouldExitOnError: false,
			run,
		});

		expect(run).toHaveBeenCalledOnce();
	});

	it('can run with a synchronous register function', async () => {
		const register = vi.fn();
		const run = vi.fn();

		await waitForBootstrap({
			shouldExitOnError: false,
			register,
			run,
		});

		expect(register).toHaveBeenCalledOnce();
		expect(run).toHaveBeenCalledOnce();
		expect(register).toHaveBeenCalledBefore(run);
	});

	it('can call an onComplete method', async () => {
		const onComplete = vi.fn();

		await waitForBootstrap({
			shouldExitOnError: false,
			register: async () => {},
			run: async () => {},
			onComplete,
		});

		expect(onComplete).toHaveBeenCalledOnce();
	});

	it('can call an onFinally method', async () => {
		const onFinally = vi.fn();

		await waitForBootstrap({
			shouldExitOnError: false,
			register: async () => {},
			run: async () => {},
			onFinally,
		});

		expect(onFinally).toHaveBeenCalledOnce();
	});

	it('logs to console if no error handler is provided', async () => {
		const error = new Error('test');
		const run = vi.fn();
		const { error: originalConsoleError } = console;

		expect(defaultOptions.errorHandler).toBe(originalConsoleError);
		const consoleError = vi
			.spyOn(console, 'error')
			.mockImplementation(() => {});
		vi.spyOn(defaultOptions, 'errorHandler').mockImplementation(consoleError);

		await waitForBootstrap({
			shouldExitOnError: false,
			register: async () => {
				throw error;
			},
			run,
		});

		expect(consoleError).toHaveBeenCalledExactlyOnceWith(error);
		expect(run).not.toHaveBeenCalled();
	});
});

describe('bootstrap async', () => {
	it('awaits the register function', async () => {
		let hasBeenCalled = false;

		await bootstrapPromise(
			() =>
				new Promise<void>((resolve) => {
					setTimeout(() => {
						hasBeenCalled = true;
						resolve();
					}, 10);
				})
		);

		expect(hasBeenCalled).toBe(true);
	});

	it('rejects if register throws', async () => {
		const error = new Error('test');

		await expect(
			bootstrapPromise(async () => {
				throw error;
			})
		).rejects.toBe(error);
	});
});
