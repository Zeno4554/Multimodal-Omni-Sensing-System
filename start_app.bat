@echo off
echo Starting AI Assistant Chat Application...
echo.

REM Load environment variables from .env file
for /f "usebackq tokens=1,2 delims==" %%a in (.env) do (
    if not "%%a"=="" if not "%%a:~0,1%"=="#" (
        set "%%a=%%b"
    )
)

REM Verify GROQ_API_KEY is set
if "%GROQ_API_KEY%"=="" (
    echo ERROR: GROQ_API_KEY not found in .env file
    echo Please make sure your .env file contains: GROQ_API_KEY=your-api-key-here
    pause
    exit /b 1
)

echo GROQ_API_KEY is set and ready
echo Starting FastAPI server...
echo.

REM Start the application
uv run app.py
