// public/script.js
document.addEventListener('DOMContentLoaded', () => {
    const labSelect = document.getElementById('lab-select');
    const questionSelect = document.getElementById('question-select');
    const codeEditor = document.getElementById('code-editor');
    const runBtn = document.getElementById('run-btn');
    const outputBox = document.getElementById('output-box');

    // Add a default Python template
    codeEditor.value = `# Your Python code here
# The program should read from standard input

def solve():
    # Example: read a line of input
    # line = input()
    # print(f"You entered: {line}")
    pass

solve()
`;

    runBtn.addEventListener('click', async () => {
        const lab = labSelect.value;
        const question = questionSelect.value;
        const code = codeEditor.value;

        if (!code.trim()) {
            outputBox.textContent = 'Error: Code cannot be empty.';
            outputBox.className = 'error';
            return;
        }

        outputBox.textContent = 'Running...';
        outputBox.className = '';

        try {
            const response = await fetch('http://localhost:3000/run', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ lab, question, code })
            });

            const result = await response.json();

            if (result.success) {
                outputBox.textContent = `✅ Success! Passed ${result.passed} / ${result.total} test cases.`;
                outputBox.className = 'success';
            } else {
                // Format Python errors to be more readable
                let errorDetails = result.details || '';
                if (errorDetails.includes('File "temp_')) {
                    errorDetails = errorDetails.substring(errorDetails.indexOf('Traceback'));
                }
                outputBox.textContent = `❌ ${result.message}\n\n${errorDetails}`;
                outputBox.className = 'error';
            }
        } catch (error) {
            outputBox.textContent = `An unexpected error occurred:\n${error.message}`;
            outputBox.className = 'error';
        }
    });
});