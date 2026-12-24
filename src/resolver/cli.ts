#!/usr/bin/env node
import { runCli } from "./cli-lib.js";

process.exitCode = await runCli(process.argv.slice(2));
