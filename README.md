# 🎭 Playwright Test Automation Framework

<div align="center">

[![Playwright](https://img.shields.io/badge/Playwright-v1.43.0-45ba4b?logo=playwright)](https://playwright.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4.0-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.0.0-339933?logo=node.js)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**A production-ready, enterprise-grade test automation framework built with Playwright and TypeScript**

*Multi-environment • Cross-browser • CI/CD Ready • Highly Extensible*

[Features](#-key-features) • [Quick Start](#-quick-start) • [Documentation](#-documentation) • [Examples](#-examples)

</div>

---

## 📖 Overview

A comprehensive **E2E test automation framework** designed for **scalability**, **maintainability**, and **enterprise deployment**. Built with **Playwright** and **TypeScript**, this framework supports multiple test types (UI, API, Visual, Mobile) across multiple environments with seamless CI/CD integration.

### Why This Framework?

✅ **Production-Ready** - Battle-tested patterns and best practices  
✅ **Type-Safe** - Full TypeScript support with strict typing  
✅ **Scalable** - Modular architecture grows with your needs  
✅ **Fast** - Parallel execution and smart retry strategies  
✅ **Developer-Friendly** - Clear structure, extensive documentation  
✅ **CI/CD Native** - Works seamlessly with all major CI/CD platforms

## 🌟 Key Features

<table>
<tr>
<td width="50%">

### 🧪 **Multi-Type Testing**
- ✅ **UI Testing** - Page Object Model with fixtures
- ✅ **API Testing** - Native Playwright API context
- ✅ **Visual Testing** - Screenshot comparison
- ✅ **Mobile Testing** - Android & iOS support
- ✅ **Regression Testing** - Comprehensive tag system

</td>
<td width="50%">

### 🌐 **Cross-Platform**
- 🌍 **Browsers** - Chromium, Firefox, WebKit, Edge
- 💻 **OS** - Windows, macOS, Linux
- 📱 **Mobile** - Android & iOS devices/emulators
- 🎭 **Modes** - Headless & Headed execution

</td>
</tr>
<tr>
<td width="50%">

### 🏗️ **Architecture**
- 📦 **Page Object Model** - Maintainable UI tests
- 🔌 **Service Layer** - Reusable API services
- 🧩 **Base Classes** - DRY principles
- 🔧 **Custom Fixtures** - Extended Playwright features
- 📚 **Helper Modules** - Domain-specific utilities

</td>
<td width="50%">

### 🚀 **CI/CD Ready**
- ⚡ **Parallel Execution** - Configurable workers
- 🔄 **Smart Retries** - Flaky test handling
- 🐳 **Docker Support** - Containerized execution
- 📊 **Multiple Reporters** - HTML, JSON, JUnit, Blob
- 🔗 **Platform Support** - GitHub Actions, Jenkins, GitLab

</td>
</tr>
<tr>
<td width="50%">

### ⚙️ **Configuration**
- 🌍 **Multi-Environment** - Dev & Prod (Staging available as example)
- 🎨 **Browser Settings** - Viewport, timeouts, args
- 📋 **Type Configs** - Per test-type configurations
- 📊 **Data Management** - JSON & Excel readers
- 🔁 **Retry Strategies** - Fixed, Linear, Exponential, Fibonacci

</td>
<td width="50%">

### 📊 **Reporting & Debug**
- 📈 **HTML Reports** - Interactive Playwright reports
- 🔍 **Trace Viewer** - Step-by-step debugging
- 📸 **Screenshots** - Auto-capture on failure
- 🎥 **Videos** - Full execution recordings
- 📝 **Enhanced Logging** - Multi-level categorized logs
- 📊 **Report Manager** - Advanced analysis & comparison

</td>
</tr>
</table>

## 📁 Project Structure

```bash
📦 PlaywrightAutomation/
├── 📂 config/                          # ⚙️ Configuration Files
│   ├── 🎨 browser.config.json         # Browser settings (viewport, headless, etc.)
│   ├── 🌍 global.config.json          # Global test configuration
│   ├── 🏷️ test-types.config.json     # Test type specific configs
│   └── 📂 env/                        # Environment variables
│       ├── dev.env                    # Development environment
│       ├── staging.env                # Staging (example only)
│       └── prod.env                   # Production environment
│
├── 📂 src/                            # 🎯 Source Code
│   ├── 📂 core/                       # Core framework components
│   │   ├── base/                      # BasePage, BaseAPI, BaseTest
│   │   ├── error/                     # Custom error classes
│   │   ├── fixtures/                  # Custom Playwright fixtures
│   │   └── lifecycle/                 # Global setup/teardown
│   │
│   ├── 📂 pages/                      # 📄 Page Object Models
│   │   ├── LoginPage.ts
│   │   ├── CartPage.ts
│   │   └── ...
│   │
│   ├── 📂 services/                   # 🔌 API Service Layer
│   │   ├── AuthService.ts
│   │   ├── CartService.ts
│   │   └── ...
│   │
│   ├── 📂 helpers/                    # 🛠️ Helper Utilities
│   │   ├── loggerHelper.ts            # Logging utilities
│   │   ├── reportManagerHelper.ts     # Report generation
│   │   ├── retryManagerHelper.ts      # Retry strategies
│   │   └── ...
│   │
│   ├── 📂 tests/                      # 🧪 Test Specifications
│   │   ├── ui/                        # UI automation tests
│   │   ├── api/                       # API tests
│   │   ├── visual/                    # Visual regression tests
│   │   └── mobile/                    # Mobile tests (Android/iOS)
│   │
│   ├── 📂 utils/                      # 🔧 Core Utilities
│   │   ├── logger.ts                  # Enhanced logging system
│   │   ├── retryManager.ts            # Smart retry manager
│   │   ├── reportManager.ts           # Report manager
│   │   ├── configLoader.ts            # Configuration loader
│   │   ├── envManager.ts              # Environment manager
│   │   ├── excelReader.ts             # Excel data reader
│   │   └── fileSystemHelper.ts        # File operations
│   │
│   ├── 📂 data/                       # 📊 Test Data
│   │   ├── users.json
│   │   ├── products.json
│   │   └── testdata.xlsx
│   │
│   ├── 📂 resources/                  # 📋 Constants & Resources
│   │   ├── constants.ts
│   │   └── tags.ts
│   │
│   └── 📂 examples/                   # 💡 Usage Examples
│       ├── retryManagerDemo.ts
│       └── reportManagerDemo.ts
│
├── 📂 reports/                        # 📊 Test Reports (Generated)
│   ├── html/                          # HTML reports
│   ├── json/                          # JSON reports
│   ├── screenshots/                   # Failure screenshots
│   ├── videos/                        # Test recordings
│   ├── traces/                        # Playwright traces
│   └── logs/                          # Test logs
│
├── 📂 test-results/                   # 🗂️ Test Artifacts (Generated)
│
├── 📄 playwright.config.ts            # 🎭 Playwright Configuration
├── 📄 package.json                    # 📦 Dependencies & Scripts
├── 📄 tsconfig.json                   # 📘 TypeScript Configuration
├── 📄 .gitignore                      # 🚫 Git Ignore Rules
└── 📄 README.md                       # 📖 Documentation (You are here)
```

## 🚀 Quick Start

### Prerequisites

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.0.0-green?logo=node.js) ![npm](https://img.shields.io/badge/npm-%3E%3D9.0.0-red?logo=npm)

- **Node.js** ≥ 18.0.0
- **npm** ≥ 9.0.0 (or yarn/pnpm)
- **Git** (for version control)

### 📥 Installation

```bash
# 1️⃣ Clone the repository
git clone <repository-url>
cd PlaywrightAutomation

# 2️⃣ Install dependencies
npm install

# 3️⃣ Install Playwright browsers
npm run playwright:install

# 4️⃣ Verify installation
npx playwright --version
# Expected output: Version 1.43.0
```

### ⚡ Quick Test Run

```bash
# Run all tests (development environment)
npm run test:dev

# Run critical smoke tests
npm run test:smoke:dev

# Run tests with UI mode (interactive)
npm run test:ui:dev

# View HTML report
npm run report
```

### 🎯 Your First Test

```bash
# Run specific test file
npx playwright test src/tests/ui/login.ui.spec.ts

# Run in debug mode
npm run test:debug

# Run in headed mode (see the browser)
npm run test:headed
```

## 💡 Examples & Demos

### 🎯 Demo Implementation: DemoBlaze

Complete automation example for [DemoBlaze](https://www.demoblaze.com/) e-commerce site.

**Demo Test Scenarios:**

<details>
<summary><b>🔐 Login & Authentication</b></summary>

- ✅ Valid credential authentication
- ❌ Invalid credential handling  
- ⚠️ Empty field validation
- 🔒 Session persistence verification
- 🔁 Logout functionality

**Test File:** `src/tests/ui/login.ui.spec.ts`
</details>

<details>
<summary><b>🛒 Shopping Cart</b></summary>

- ➕ Add products to cart
- ➖ Remove items from cart
- 📊 Update quantities
- 💰 Calculate totals
- 🧹 Clear entire cart

**Test File:** `src/tests/ui/cart.ui.spec.ts`
</details>

<details>
<summary><b>🔌 API Testing</b></summary>

- 🔑 Authentication endpoints
- 🛒 Cart operations API
- 📦 Product management
- ❌ Error handling
- 🔄 Data integrity validation

**Test Files:** `src/tests/api/*.spec.ts`
</details>

### 🛠️ Framework Utilities

Run demo scripts to see framework utilities in action:

```bash
# Retry Manager Demo (Smart retry strategies)
npm run demo:retry

# Report Manager Demo (Report generation & analysis)
npm run demo:report

# Logger Demo (Multi-level logging)
npm run demo:logger
```

# Run tests with UI mode (interactive)
npm run test:ui:dev

# View HTML report
npm run report
```

### 🎯 Your First Test

```bash
# Run specific test file
npx playwright test src/tests/ui/login.ui.spec.ts

# Run in debug mode
npm run test:debug

# Run in headed mode (see the browser)
npm run test:headed
```

## ▶️ Running Tests

> **⚠️ Note:** Currently, only **`dev`** and **`prod`** environments are configured. Staging is shown as an example for multi-environment setup.

### 🌐 By Environment

<details>
<summary><b>🔧 Development Environment</b></summary>

```bash
npm run test:dev                # All tests
npm run test:smoke:dev          # Smoke tests
npm run test:regression:dev     # Regression suite
npm run test:critical:dev       # Critical path tests
npm run test:ui:dev             # UI mode (interactive)
npm run test:api:dev            # API tests only
npm run test:visual:dev         # Visual regression
npm run test:mobile:dev         # Mobile tests
npm run test:auth:dev           # Authentication tests
npm run test:cart:dev           # Cart functionality
```
</details>

<details>
<summary><b>🏗️ Staging Environment</b> <i>(Example - Not Currently Configured)</i></summary>

> **ℹ️ Info:** Staging commands are included as examples for multi-environment setup. To use staging, configure `config/env/staging.env` first.

```bash
npm run test:staging            # All tests
npm run test:smoke:staging      # Smoke tests
npm run test:regression:staging # Regression suite
npm run test:critical:staging   # Critical path tests
npm run test:api:staging        # API tests
npm run test:visual:staging     # Visual regression
npm run test:mobile:staging     # Mobile tests
```
</details>

<details>
<summary><b>🌐 Production Environment</b></summary>

```bash
npm run test:prod               # All tests
npm run test:smoke:prod         # Smoke tests
npm run test:regression:prod    # Regression suite
npm run test:critical:prod      # Critical path tests
npm run test:api:prod           # API tests
```
</details>

### 🏷️ By Test Type

| Test Type | Command | Description |
|-----------|---------|-------------|
| 🖥️ UI | `npm run test:ui:dev` | Browser UI automation |
| 🔌 API | `npm run test:api:dev` | RESTful API testing |
| 👀 Visual | `npm run test:visual:dev` | Visual regression |
| 📱 Mobile | `npm run test:mobile:dev` | Android & iOS testing |
| 🔐 Auth | `npm run test:auth:dev` | Authentication flows |
| 🛒 Cart | `npm run test:cart:dev` | Shopping cart features |
| ⚡ Critical | `npm run test:critical:dev` | Critical business paths |
| 💨 Smoke | `npm run test:smoke:dev` | Quick validation suite |

### 🎭 Advanced Execution

```bash
# Specific browsers
npm run test:chrome             # Chromium only
npm run test:firefox            # Firefox only
npm run test:webkit             # WebKit only
npm run test:all-browsers       # All browsers

# Debug & Analysis
npm run test:headed             # With visible browser
npm run test:debug              # Debug mode
npm run test:debug:dev          # Debug with dev env
npm run test:trace              # With trace recording
npm run test:trace:dev          # Trace with dev env

# Parallel execution
npm run test:parallel           # 4 workers (default)
npm run test:sequential         # 1 worker (for debugging)
npm run test:parallel:dev       # Parallel with dev env

# Retry strategies
npm run test:retry              # Auto-retry failed tests (2x)
npm run test:retry:dev          # Retry with dev env
npm run test:flaky              # Test flaky tests (3 retries)
```

## 📊 Reports & Debugging

### 📈 Viewing Reports

```bash
# Open HTML report
npm run report              # Opens in browser
npm run report:open         # Same as above
npm run report:html         # Show HTML report

# Generate specific formats
npm run report:json         # JSON format
npm run report:junit        # JUnit XML (for CI)
```

### 🗂️ Report Locations

| Report Type | Location | Description |
|-------------|----------|-------------|
| 📄 HTML | `reports/html/` | Interactive web report |
| 📊 JSON | `reports/test-results.json` | Programmatic analysis |
| 📋 JUnit | `reports/junit.xml` | CI/CD integration |
| 🔍 Traces | `reports/traces/` | Detailed execution traces |
| 📸 Screenshots | `reports/screenshots/` | Failure screenshots |
| 🎥 Videos | `reports/videos/` | Full test recordings |
| 📝 Logs | `reports/logs/` | Detailed test logs |

### 🔍 Debugging

```bash
# Debug specific test
npx playwright test src/tests/ui/login.ui.spec.ts --debug

# Show trace viewer
npx playwright show-trace reports/traces/trace.zip

# Generate trace
npm run test:trace:dev
```

## 🏷️ Test Tags

Tests are organized using tags for flexible execution:

- `@smoke` - Critical path smoke tests
- `@regression` - Full regression suite
- `@ui` - UI tests
- `@api` - API tests
- `@visual` - Visual regression tests
- `@load` - Load/performance tests
- `@mobile` - Mobile tests

## 🔧 Configuration

The framework is highly configurable to support various testing needs and environments.

### Environment Configuration
Configure environment-specific settings in `config/env/`:

**`dev.env`** - Development Environment
```env
BASE_URL=https://dev.demoblaze.com
API_URL=https://api.dev.demoblaze.com
TIMEOUT=30000
```

**`staging.env`** - Staging Environment
```env
BASE_URL=https://staging.demoblaze.com
API_URL=https://api.staging.demoblaze.com
TIMEOUT=30000
```

**`prod.env`** - Production Environment
```env
BASE_URL=https://www.demoblaze.com
API_URL=https://api.demoblaze.com
TIMEOUT=30000
```

### Browser Configuration
Modify `config/browser.config.json` for browser-specific settings:
```json
{
  "chromium": { "headless": false, "viewport": { "width": 1920, "height": 1080 } },
  "firefox": { "headless": true },
  "webkit": { "headless": true }
}
```

### Test Type Configuration
Configure test type settings in `config/test-types.config.json`:
```json
{
  "ui": { "timeout": 30000, "retries": 2 },
  "api": { "timeout": 10000, "retries": 1 },
  "visual": { "threshold": 0.2 }
}
```

### Playwright Configuration
Main configuration in `playwright.config.ts`:
- Workers and parallelization
- Test timeout and retry settings
- Reporter configuration
- Global setup/teardown hooks

## 🧪 Writing Tests

### UI Test Example
```typescript
import { test } from '@/core/fixtures/web.fixture';
import { LoginPage } from '@/pages/LoginPage';

test.describe('Login Tests', () => {
  test('should login successfully @smoke @ui', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('user@example.com', 'password');
  });
});
```

### API Test Example
```typescript
import { test } from '@/core/fixtures/api.fixture';

test.describe('API Tests', () => {
  test('should authenticate user @smoke @api', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: { email: 'user@example.com', password: 'password' }
    });
    expect(response.ok()).toBeTruthy();
  });
});
```

## 🚀 CI/CD Integration

### GitHub Actions

The framework includes pre-configured GitHub Actions workflows:

```yaml
# .github/workflows/tests.yml
name: Playwright Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
## 🚀 CI/CD Integration

### GitHub Actions

Pre-configured workflow for automated testing:

```yaml
# .github/workflows/playwright.yml
name: Playwright Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        environment: [dev, prod]  # Use only configured environments
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run test:smoke:${{ matrix.environment }}
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report-${{ matrix.environment }}
          path: reports/
          retention-days: 30
```

### Jenkins Pipeline

```groovy
pipeline {
    agent any
    
    parameters {
        choice(name: 'ENV', choices: ['dev', 'prod'], description: 'Environment')  # Only configured environments
        choice(name: 'TEST_TYPE', choices: ['smoke', 'regression', 'all'], description: 'Test Type')
    }
    
    stages {
        stage('Install') {
            steps {
                sh 'npm ci'
                sh 'npx playwright install --with-deps'
            }
        }
        
        stage('Test') {
            steps {
                sh "npm run test:${params.TEST_TYPE}:${params.ENV}"
            }
        }
        
        stage('Report') {
            steps {
                publishHTML(target: [
                    reportDir: 'reports/html',
                    reportFiles: 'index.html',
                    reportName: 'Playwright Report',
                    keepAll: true
                ])
                
                junit 'reports/junit.xml'
            }
        }
    }
    
    post {
        always {
            archiveArtifacts artifacts: 'reports/**/*', allowEmptyArchive: true
        }
    }
}
```

### Docker Support

```dockerfile
FROM mcr.microsoft.com/playwright:v1.43.0-focal

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Set environment
ENV NODE_ENV=production

# Run tests
CMD ["npm", "run", "ci:test"]
```

**Docker Compose:**

```yaml
version: '3.8'
services:
  playwright-tests:
    build: .
    environment:
      - ENV=dev
      - BASE_URL=https://www.demoblaze.com
    volumes:
      - ./reports:/app/reports
```

### GitLab CI

```yaml
# .gitlab-ci.yml
image: mcr.microsoft.com/playwright:v1.43.0-focal

stages:
  - test
  - report

test:
  stage: test
  script:
    - npm ci
    - npx playwright install
    - npm run test:smoke:dev
  artifacts:
    when: always
    paths:
      - reports/
    expire_in: 30 days
```

## 📚 Documentation

### 🏷️ Test Tags

Organize and filter tests using tags:

| Tag | Purpose | Usage |
|-----|---------|-------|
| `@smoke` | Critical path tests | `npm run test:smoke:dev` |
| `@regression` | Full test suite | `npm run test:regression:dev` |
| `@critical` | Business-critical paths | `npm run test:critical:dev` |
| `@ui` | UI tests only | `npm run test:ui:dev` |
| `@api` | API tests only | `npm run test:api:dev` |
| `@visual` | Visual regression | `npm run test:visual:dev` |
| `@mobile` | Mobile tests | `npm run test:mobile:dev` |
| `@flaky` | Known flaky tests | `npm run test:flaky` |
| `@auth` | Authentication tests | `npm run test:auth:dev` |
| `@cart` | Cart functionality | `npm run test:cart:dev` |

### ⚙️ Configuration

<details>
<summary><b>🌍 Environment Configuration</b></summary>

> **Available Environments:** `dev` and `prod` | **Example Environment:** `staging`

Configure in `config/env/`:

**Development** (`dev.env`):
```env
BASE_URL=https://dev.demoblaze.com
API_BASE_URL=https://api.dev.demoblaze.com
BROWSER=chromium
HEADLESS=false
WORKERS=4
TIMEOUT=30000
```

**Staging** (`staging.env`) - *Example Configuration*:
> **Note:** This is an example. Staging environment is not currently configured.

```env
BASE_URL=https://staging.demoblaze.com
API_BASE_URL=https://api.staging.demoblaze.com
BROWSER=chromium
HEADLESS=true
WORKERS=8
TIMEOUT=30000
```

**Production** (`prod.env`):
```env
BASE_URL=https://www.demoblaze.com
API_BASE_URL=https://api.demoblaze.com
BROWSER=chromium
HEADLESS=true
WORKERS=10
TIMEOUT=60000
```
</details>

<details>
<summary><b>🎨 Browser Configuration</b></summary>

Edit `config/browser.config.json`:

```json
{
  "browsers": {
    "chromium": {
      "enabled": true,
      "headless": false,
      "viewport": { "width": 1920, "height": 1080 }
    },
    "firefox": {
      "enabled": true,
      "headless": true,
      "viewport": { "width": 1920, "height": 1080 }
    },
    "webkit": {
      "enabled": true,
      "headless": true,
      "viewport": { "width": 1920, "height": 1080 }
    },
    "edge": {
      "enabled": false,
      "headless": false,
      "viewport": { "width": 1920, "height": 1080 }
    }
  }
}
```
</details>

<details>
<summary><b>🏷️ Test Type Configuration</b></summary>

Edit `config/test-types.config.json`:

```json
{
  "ui": {
    "timeout": 30000,
    "retries": 2,
    "screenshot": "only-on-failure"
  },
  "api": {
    "timeout": 10000,
    "retries": 1,
    "screenshot": "off"
  },
  "visual": {
    "threshold": 0.2,
    "retries": 0,
    "screenshot": "on"
  },
  "mobile": {
    "timeout": 45000,
    "retries": 3,
    "screenshot": "only-on-failure"
  }
}
```
</details>

### 🧪 Writing Tests

<details>
<summary><b>UI Test Example</b></summary>

```typescript
import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';

test.describe('Login Tests @ui @auth', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test('should login with valid credentials @smoke @critical', async () => {
    await loginPage.login('user@example.com', 'password123');
    await expect(loginPage.welcomeMessage).toBeVisible();
  });

  test('should show error for invalid credentials @regression', async () => {
    await loginPage.login('invalid@example.com', 'wrong');
    await expect(loginPage.errorMessage).toContainText('Invalid credentials');
  });
});
```
</details>

<details>
<summary><b>API Test Example</b></summary>

```typescript
import { test, expect } from '@playwright/test';

test.describe('API Tests @api', () => {
  const baseURL = 'https://api.demoblaze.com';

  test('should authenticate user @smoke @critical', async ({ request }) => {
    const response = await request.post(`${baseURL}/login`, {
      data: {
        username: 'testuser',
        password: 'Test123!'
      }
    });

    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);
    
    const body = await response.json();
    expect(body).toHaveProperty('Auth_token');
  });

  test('should return 401 for invalid credentials @regression', async ({ request }) => {
    const response = await request.post(`${baseURL}/login`, {
      data: {
        username: 'invalid',
        password: 'wrong'
      }
    });

    expect(response.status()).toBe(401);
  });
});
```
</details>

<details>
<summary><b>Page Object Model Example</b></summary>

```typescript
import { Page, Locator } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly welcomeMessage: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.usernameInput = page.locator('#loginusername');
    this.passwordInput = page.locator('#loginpassword');
    this.loginButton = page.locator('button:has-text("Log in")');
    this.welcomeMessage = page.locator('#nameofuser');
    this.errorMessage = page.locator('.error-message');
  }

  async goto() {
    await this.page.goto('/');
  }

  async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async isLoggedIn(): Promise<boolean> {
    return await this.welcomeMessage.isVisible();
  }
}
```
</details>

## 📚 Best Practices

### ✅ Test Organization
- ✔️ Keep tests **independent** and **isolated**
- ✔️ Use **meaningful** test descriptions  
- ✔️ Follow **AAA pattern** (Arrange, Act, Assert)
- ✔️ Tag tests appropriately (`@smoke`, `@regression`, etc.)
- ✔️ Group related tests with `test.describe()`
- ✔️ Use `beforeEach`/`afterEach` for common setup

### 📄 Page Object Model
- ✔️ One page class per page/component
- ✔️ Use **descriptive** method names
- ✔️ Keep selectors centralized in the page class
- ✔️ Return page objects for **method chaining**
- ✔️ Make methods **reusable** and **atomic**
- ✔️ Use TypeScript for **type safety**

### 📊 Data Management
- ✔️ Store test data in `src/data/` directory
- ✔️ Use **JSON** for simple data structures
- ✔️ Use **Excel** for complex datasets
- ✔️ **Never hardcode** sensitive data (credentials, tokens)
- ✔️ Use environment variables for configuration
- ✔️ Implement data factories for test data generation

### 🛡️ Error Handling
- ✔️ Use **custom error classes** for clarity
- ✔️ Implement **retry logic** for flaky operations
- ✔️ Add **meaningful error messages**
- ✔️ Capture **screenshots** on failures
- ✔️ Enable **traces** for debugging
- ✔️ Log important test steps

### 🚀 Performance
- ✔️ Run tests in **parallel** when possible
- ✔️ Use **headless mode** in CI/CD
- ✔️ Optimize **wait strategies** (avoid hard waits)
- ✔️ Clean up test data after execution
- ✔️ Use **test fixtures** for common setup
- ✔️ Enable **caching** for dependencies

## 🔧 Troubleshooting

<details>
<summary><b>❌ Tests failing in CI but passing locally</b></summary>

**Possible causes:**
- Browser version compatibility
- Missing environment variables
- Insufficient timeouts for CI environment
- Different screen resolutions/viewports

**Solutions:**
```bash
# Check browser versions match
npx playwright --version

# Set CI-specific timeouts
# In playwright.config.ts:
timeout: isCI() ? 60000 : 30000

# Use explicit waits
await page.waitForLoadState('networkidle');
```
</details>

<details>
<summary><b>🔍 Element not found errors</b></summary>

**Solutions:**
```typescript
// Use explicit waits
await page.waitForSelector('#my-element', { state: 'visible' });

// Wait for network to be idle
await page.waitForLoadState('networkidle');

// Check if element is in viewport
await page.locator('#my-element').scrollIntoViewIfNeeded();

// Increase timeout for slow elements
await page.locator('#slow-element').click({ timeout: 30000 });
```
</details>

<details>
<summary><b>⚠️ Flaky tests</b></summary>

**Solutions:**
```typescript
// Use proper wait strategies
await page.waitForSelector('#element');
await page.waitForLoadState('domcontentloaded');

// Use auto-waiting Playwright methods
await page.click('button'); // Automatically waits

// Enable retries in config
retries: isCI() ? 2 : 0

// Use our retry manager
import { RetryManager } from './src/utils/retryManager';

await RetryManager.retry(
  async () => await unstableOperation(),
  { maxAttempts: 3, strategy: 'exponential' }
);
```
</details>

<details>
<summary><b>🐌 Slow test execution</b></summary>

**Solutions:**
```bash
# Enable parallel execution
npm run test:parallel

# Use headless mode
HEADLESS=true npm run test:dev

# Optimize wait times - avoid fixed delays
# DON'T: await page.waitForTimeout(5000);
# DO: await page.waitForSelector('#element');

# Clean up reports regularly
npm run clean
```
</details>

## 🛠️ Utilities & Helpers

### 📝 Logger

Advanced logging system with multiple levels:

```typescript
import { Logger, LogLevel } from './src/utils/logger';

Logger.setLogLevel(LogLevel.DEBUG);
Logger.info('Test started');
Logger.debug('Debug info', { userId: 123 });
Logger.error('Test failed', error);

// Category loggers
const apiLogger = Logger.createLogger('API');
apiLogger.info('API call successful');
```

### 🔄 Retry Manager

Smart retry strategies for flaky operations:

```typescript
import { RetryManager, RetryStrategy } from './src/utils/retryManager';

// Exponential backoff
await RetryManager.retry(
  async () => await flaky Operation(),
  {
    maxAttempts: 5,
    delay: 1000,
    strategy: RetryStrategy.EXPONENTIAL
  }
);

// Retry until condition
const result = await RetryManager.retryUntil(
  async () => await checkStatus(),
  (status) => status === 'completed',
  { maxAttempts: 10, delay: 2000 }
);
```

### 📊 Report Manager

Generate and analyze test reports:

```typescript
import { ReportManager } from './src/utils/reportManager';

// Parse Playwright report
const report = ReportManager.parsePlaywrightReport('reports/test-results.json');

// Generate HTML report
ReportManager.generateHtmlReport(report, 'reports/custom-report.html');

// Analyze failures
const failures = ReportManager.analyzeFailures(report);
console.log(`Failed: ${failures.length} tests`);
```

## 🤝 Contributing

We welcome contributions! Here's how:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

### Contribution Guidelines

- Follow existing code style and patterns
- Add tests for new features
- Update documentation as needed
- Ensure all tests pass before submitting
- Use meaningful commit messages

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

## 📧 Support & Contact

Need help? Have questions?

- 📖 Check the [documentation](#-documentation)
- 🐛 [Open an issue](../../issues) for bug reports
- 💡 [Start a discussion](../../discussions) for questions
- 📧 Contact the maintainers

---

<div align="center">

**Built with ❤️ using Playwright and TypeScript**

⭐ Star this repo if you find it helpful!

[Back to Top](#-playwright-test-automation-framework)

</div>
- Enable parallel execution
- Use headless mode
- Optimize wait times

## 🤝 Contributing

We welcome contributions! Here's how:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

### Contribution Guidelines

- Follow existing code style and patterns
- Add tests for new features
- Update documentation as needed
- Ensure all tests pass before submitting
- Use meaningful commit messages

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

## 📧 Support & Contact

Need help? Have questions?

- 📖 Check the [documentation](#-documentation)
- 🐛 [Open an issue](../../issues) for bug reports
- 💡 [Start a discussion](../../discussions) for questions
- 📧 Contact the maintainers

---

<div align="center">

**Built with ❤️ using Playwright and TypeScript**

⭐ Star this repo if you find it helpful!

[Back to Top](#-playwright-test-automation-framework)

</div>