// server.js
const express = require('express');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.post('/run', async (req, res) => {
    const { code, lab, question } = req.body;

    if (!code) {
        return res.status(400).json({ error: 'No code provided.' });
    }

    // Create a temporary unique directory for execution
    const uniqueDir = `temp_${Date.now()}`;
    fs.mkdirSync(uniqueDir, { recursive: true });

    const filePath = path.join(uniqueDir, 'main.py');
    fs.writeFileSync(filePath, code);

    // --- Python doesn't need compilation, so we go straight to execution ---
    const inputFolderPath = path.join(__dirname, 'inputs', lab, question);
    const outputFolderPath = path.join(__dirname, 'outputs', lab, question);

    let testCasesPassed = 0;
    let totalTestCases = 0;

    try {
        const inputFiles = fs.readdirSync(inputFolderPath).filter(f => f.endsWith('.txt'));
        totalTestCases = inputFiles.length;
        
        if (totalTestCases === 0) {
            throw new Error("No test cases found for the selected problem.");
        }

        for (const inputFile of inputFiles) {
            const inputFilePath = path.join(inputFolderPath, inputFile);
            const expectedOutputFilePath = path.join(outputFolderPath, inputFile.replace('input', 'output'));
            
            const inputData = fs.readFileSync(inputFilePath, 'utf-8');
            const expectedOutputData = fs.readFileSync(expectedOutputFilePath, 'utf-8').trim();

            const executionPromise = new Promise((resolve, reject) => {
                // The command is now 'python' instead of executing a compiled file
                const child = exec(`python ${filePath}`, (runError, runStdout, runStderr) => {
                    if (runError) {
                        reject({ type: 'Runtime Error', details: runStderr });
                        return;
                    }
                    
                    const actualOutput = runStdout.trim();
                    if (actualOutput === expectedOutputData) {
                        testCasesPassed++;
                        resolve({ status: 'Passed' });
                    } else {
                        resolve({ status: 'Failed', expected: expectedOutputData, got: actualOutput });
                    }
                });
                
                // Pipe input data to the process's stdin
                child.stdin.write(inputData);
                child.stdin.end();

                // Timeout to prevent infinite loops
                setTimeout(() => {
                    child.kill();
                    reject({ type: 'Timeout Error', details: 'Execution timed out after 5 seconds.' });
                }, 5000);
            });

            await executionPromise;
        }

        res.json({
            success: true,
            message: "Execution Finished",
            passed: testCasesPassed,
            total: totalTestCases,
        });

    } catch (e) {
        res.json({
            success: false,
            message: e.type || "Execution Error",
            details: e.details || e.message
        });
    } finally {
        // Clean up the temporary directory
        fs.rmSync(uniqueDir, { recursive: true, force: true });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});