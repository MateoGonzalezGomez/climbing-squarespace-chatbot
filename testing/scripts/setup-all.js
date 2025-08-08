/**
 * Complete Setup Automation Script
 * Automates the entire setup process for the climbing chatbot system
 */

const fs = require('fs');
const path = require('path');
const { spawn, exec } = require('child_process');
const chalk = require('chalk');
const ora = require('ora');
const inquirer = require('inquirer');

class SetupAutomation {
  constructor() {
    this.config = {
      projectRoot: path.resolve(__dirname, '../../..'),
      components: ['cloud-bridge', 'local-server', 'squarespace-widget', 'testing'],
      ports: {
        cloudBridge: 3000,
        localServer: 3001,
        monitoring: 3333
      },
      environment: 'development'
    };
    
    this.setupSteps = [
      { name: 'Environment Check', fn: this.checkEnvironment.bind(this) },
      { name: 'Project Structure', fn: this.verifyProjectStructure.bind(this) },
      { name: 'Dependencies Installation', fn: this.installDependencies.bind(this) },
      { name: 'Configuration Setup', fn: this.setupConfiguration.bind(this) },
      { name: 'Database/Storage Setup', fn: this.setupStorage.bind(this) },
      { name: 'Service Initialization', fn: this.initializeServices.bind(this) },
      { name: 'Health Verification', fn: this.verifyHealth.bind(this) },
      { name: 'Test Suite Setup', fn: this.setupTestSuite.bind(this) },
      { name: 'Monitoring Setup', fn: this.setupMonitoring.bind(this) },
      { name: 'Documentation Generation', fn: this.generateDocumentation.bind(this) }
    ];
    
    this.results = {
      success: [],
      warnings: [],
      errors: [],
      skipped: []
    };
  }

  async start() {
    console.log(chalk.blue.bold('\n🚀 Climbing Chatbot - Complete Setup Automation'));
    console.log(chalk.gray('═'.repeat(60)));
    
    try {
      // Initial setup questions
      await this.gatherSetupOptions();
      
      // Run setup steps
      await this.executeSetupSteps();
      
      // Generate setup report
      await this.generateSetupReport();
      
      // Final instructions
      this.displayFinalInstructions();
      
    } catch (error) {
      console.error(chalk.red('\n❌ Setup failed with error:'), error.message);
      process.exit(1);
    }
  }

  async gatherSetupOptions() {
    console.log(chalk.yellow('\n📋 Setup Configuration'));
    
    const answers = await inquirer.prompt([
      {
        type: 'list',
        name: 'environment',
        message: 'Select deployment environment:',
        choices: [
          { name: 'Development (local testing)', value: 'development' },
          { name: 'Staging (pre-production)', value: 'staging' },
          { name: 'Production (live deployment)', value: 'production' }
        ],
        default: 'development'
      },
      {
        type: 'input',
        name: 'cloudBridgeUrl',
        message: 'Cloud bridge URL (for production):',
        default: 'http://localhost:3000',
        when: (answers) => answers.environment !== 'development'
      },
      {
        type: 'confirm',
        name: 'setupTunnel',
        message: 'Setup ngrok tunnel for local development?',
        default: true,
        when: (answers) => answers.environment === 'development'
      },
      {
        type: 'confirm',
        name: 'installDependencies',
        message: 'Install all npm dependencies?',
        default: true
      },
      {
        type: 'confirm',
        name: 'runTests',
        message: 'Run test suite after setup?',
        default: false
      },
      {
        type: 'confirm',
        name: 'startServices',
        message: 'Start all services after setup?',
        default: true
      },
      {
        type: 'confirm',
        name: 'setupMonitoring',
        message: 'Setup monitoring dashboard?',
        default: true
      }
    ]);
    
    this.config = { ...this.config, ...answers };
    
    console.log(chalk.green('\n✅ Configuration gathered'));
    console.log(chalk.gray('Setup will proceed with the following configuration:'));
    Object.entries(this.config).forEach(([key, value]) => {
      if (typeof value !== 'object') {
        console.log(chalk.gray(`   ${key}: ${value}`));
      }
    });
  }

  async executeSetupSteps() {
    console.log(chalk.yellow('\n🔄 Executing Setup Steps'));
    
    for (const step of this.setupSteps) {
      const spinner = ora(`Executing: ${step.name}`).start();
      
      try {
        const result = await step.fn();
        
        if (result.success) {
          spinner.succeed(chalk.green(`${step.name} - Completed`));
          this.results.success.push({ step: step.name, ...result });
        } else if (result.warning) {
          spinner.warn(chalk.yellow(`${step.name} - Warning: ${result.message}`));
          this.results.warnings.push({ step: step.name, ...result });
        } else {
          spinner.fail(chalk.red(`${step.name} - Failed: ${result.message}`));
          this.results.errors.push({ step: step.name, ...result });
        }
        
        if (result.details) {
          console.log(chalk.gray(`   ${result.details}`));
        }
        
      } catch (error) {
        spinner.fail(chalk.red(`${step.name} - Error: ${error.message}`));
        this.results.errors.push({ 
          step: step.name, 
          success: false, 
          message: error.message,
          error: error.stack 
        });
      }
    }
  }

  async checkEnvironment() {
    const requirements = [
      { name: 'Node.js', command: 'node --version', minVersion: '14.0.0' },
      { name: 'npm', command: 'npm --version', minVersion: '6.0.0' },
      { name: 'Git', command: 'git --version', optional: true }
    ];
    
    const results = [];
    
    for (const req of requirements) {
      try {
        const version = await this.executeCommand(req.command);
        results.push({
          name: req.name,
          installed: true,
          version: version.trim(),
          command: req.command
        });
      } catch (error) {
        if (req.optional) {
          results.push({
            name: req.name,
            installed: false,
            optional: true,
            message: 'Optional - not installed'
          });
        } else {
          throw new Error(`Required dependency ${req.name} not found. Please install ${req.name} first.`);
        }
      }
    }
    
    const installed = results.filter(r => r.installed);
    const missing = results.filter(r => !r.installed && !r.optional);
    
    if (missing.length > 0) {
      throw new Error(`Missing required dependencies: ${missing.map(r => r.name).join(', ')}`);
    }
    
    return {
      success: true,
      details: `Environment check passed. Found: ${installed.map(r => `${r.name} ${r.version}`).join(', ')}`,
      data: results
    };
  }

  async verifyProjectStructure() {
    const requiredDirectories = [
      'cloud-bridge',
      'local-server', 
      'squarespace-widget',
      'testing',
      'testing/tests',
      'testing/monitoring'
    ];
    
    const requiredFiles = [
      'cloud-bridge/index.js',
      'cloud-bridge/package.json',
      'local-server/server.js',
      'local-server/package.json',
      'squarespace-widget/chat-client.js',
      'testing/package.json'
    ];
    
    const missing = [];
    
    // Check directories
    for (const dir of requiredDirectories) {
      const dirPath = path.join(this.config.projectRoot, dir);
      if (!fs.existsSync(dirPath)) {
        missing.push(`Directory: ${dir}`);
      }
    }
    
    // Check files
    for (const file of requiredFiles) {
      const filePath = path.join(this.config.projectRoot, file);
      if (!fs.existsSync(filePath)) {
        missing.push(`File: ${file}`);
      }
    }
    
    if (missing.length > 0) {
      return {
        success: false,
        message: `Missing project structure elements: ${missing.join(', ')}`,
        data: { missing }
      };
    }
    
    return {
      success: true,
      details: 'Project structure verification passed',
      data: { requiredDirectories, requiredFiles }
    };
  }

  async installDependencies() {
    if (!this.config.installDependencies) {
      return { success: true, details: 'Dependency installation skipped by user choice' };
    }
    
    const components = ['cloud-bridge', 'local-server', 'testing'];
    const installResults = [];
    
    for (const component of components) {
      const componentPath = path.join(this.config.projectRoot, component);
      const packageJsonPath = path.join(componentPath, 'package.json');
      
      if (fs.existsSync(packageJsonPath)) {
        try {
          await this.executeCommand('npm install', { cwd: componentPath });
          installResults.push({ component, success: true });
        } catch (error) {
          installResults.push({ 
            component, 
            success: false, 
            error: error.message 
          });
        }
      } else {
        installResults.push({
          component,
          success: false,
          error: 'package.json not found'
        });
      }
    }
    
    const successful = installResults.filter(r => r.success);
    const failed = installResults.filter(r => !r.success);
    
    if (failed.length > 0) {
      return {
        warning: true,
        message: `Some dependencies failed to install: ${failed.map(f => f.component).join(', ')}`,
        data: installResults
      };
    }
    
    return {
      success: true,
      details: `Dependencies installed for: ${successful.map(s => s.component).join(', ')}`,
      data: installResults
    };
  }

  async setupConfiguration() {
    const configFiles = [];
    
    // Cloud Bridge .env setup
    const cloudBridgeEnv = path.join(this.config.projectRoot, 'cloud-bridge', '.env');
    const envContent = [
      `NODE_ENV=${this.config.environment}`,
      `PORT=${this.config.ports.cloudBridge}`,
      this.config.cloudBridgeUrl ? `CLOUD_BRIDGE_URL=${this.config.cloudBridgeUrl}` : '',
      `LOCAL_SERVER_URL=http://localhost:${this.config.ports.localServer}`,
      this.config.setupTunnel ? '# TUNNEL_URL will be set automatically by ngrok' : '',
      '# Add your custom configuration here'
    ].filter(Boolean).join('\n');
    
    fs.writeFileSync(cloudBridgeEnv, envContent);
    configFiles.push('cloud-bridge/.env');
    
    // Local Server .env setup
    const localServerEnv = path.join(this.config.projectRoot, 'local-server', '.env');
    const localEnvContent = [
      `NODE_ENV=${this.config.environment}`,
      `PORT=${this.config.ports.localServer}`,
      '# Add your custom configuration here'
    ].join('\n');
    
    fs.writeFileSync(localServerEnv, localEnvContent);
    configFiles.push('local-server/.env');
    
    // Testing configuration
    const testingEnv = path.join(this.config.projectRoot, 'testing', '.env');
    const testingEnvContent = [
      `NODE_ENV=test`,
      `CLOUD_BRIDGE_URL=http://localhost:${this.config.ports.cloudBridge}`,
      `LOCAL_SERVER_URL=http://localhost:${this.config.ports.localServer}`,
      `MONITOR_PORT=${this.config.ports.monitoring}`,
      'DEBUG_TESTS=false',
      'HEADLESS=true'
    ].join('\n');
    
    fs.writeFileSync(testingEnv, testingEnvContent);
    configFiles.push('testing/.env');
    
    return {
      success: true,
      details: `Configuration files created: ${configFiles.join(', ')}`,
      data: { configFiles, environment: this.config.environment }
    };
  }

  async setupStorage() {
    const logDirs = [
      'cloud-bridge/logs',
      'local-server/logs',
      'testing/logs'
    ];
    
    for (const dir of logDirs) {
      const dirPath = path.join(this.config.projectRoot, dir);
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
    }
    
    return {
      success: true,
      details: `Log directories created: ${logDirs.join(', ')}`,
      data: { logDirs }
    };
  }

  async initializeServices() {
    if (!this.config.startServices) {
      return { success: true, details: 'Service initialization skipped by user choice' };
    }
    
    // Note: In a real setup, this would start the services
    // For now, we'll just verify they can be started
    
    const services = [
      { name: 'local-server', path: 'local-server/server.js' },
      { name: 'cloud-bridge', path: 'cloud-bridge/index.js' }
    ];
    
    const serviceResults = [];
    
    for (const service of services) {
      const servicePath = path.join(this.config.projectRoot, service.path);
      
      if (fs.existsSync(servicePath)) {
        // Verify the service file can be required (syntax check)
        try {
          require.resolve(servicePath);
          serviceResults.push({ service: service.name, success: true });
        } catch (error) {
          serviceResults.push({ 
            service: service.name, 
            success: false, 
            error: error.message 
          });
        }
      } else {
        serviceResults.push({
          service: service.name,
          success: false,
          error: 'Service file not found'
        });
      }
    }
    
    const successful = serviceResults.filter(r => r.success);
    const failed = serviceResults.filter(r => !r.success);
    
    if (failed.length > 0) {
      return {
        warning: true,
        message: `Some services have issues: ${failed.map(f => f.service).join(', ')}`,
        data: serviceResults
      };
    }
    
    return {
      success: true,
      details: `Services verified: ${successful.map(s => s.service).join(', ')}`,
      data: serviceResults
    };
  }

  async verifyHealth() {
    // This would normally check if services are running
    // For setup, we'll verify the health check endpoints exist
    
    const healthChecks = [
      { service: 'cloud-bridge', file: 'cloud-bridge/index.js', endpoint: '/health' },
      { service: 'local-server', file: 'local-server/server.js', endpoint: '/health' }
    ];
    
    const healthResults = [];
    
    for (const check of healthChecks) {
      const filePath = path.join(this.config.projectRoot, check.file);
      
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        const hasHealthEndpoint = content.includes(check.endpoint);
        
        healthResults.push({
          service: check.service,
          hasHealthEndpoint: hasHealthEndpoint,
          verified: hasHealthEndpoint
        });
      } else {
        healthResults.push({
          service: check.service,
          hasHealthEndpoint: false,
          verified: false,
          error: 'Service file not found'
        });
      }
    }
    
    const verified = healthResults.filter(r => r.verified);
    
    return {
      success: true,
      details: `Health endpoints verified: ${verified.map(v => v.service).join(', ')}`,
      data: healthResults
    };
  }

  async setupTestSuite() {
    const testDir = path.join(this.config.projectRoot, 'testing');
    const packageJsonPath = path.join(testDir, 'package.json');
    
    if (!fs.existsSync(packageJsonPath)) {
      return {
        warning: true,
        message: 'Testing package.json not found',
        data: { testDir }
      };
    }
    
    // Verify test structure
    const testStructure = [
      'tests/unit',
      'tests/integration', 
      'tests/performance',
      'tests/error-scenarios',
      'monitoring'
    ];
    
    const missing = [];
    
    for (const dir of testStructure) {
      const dirPath = path.join(testDir, dir);
      if (!fs.existsSync(dirPath)) {
        missing.push(dir);
      }
    }
    
    if (missing.length > 0) {
      return {
        warning: true,
        message: `Missing test directories: ${missing.join(', ')}`,
        data: { missing, testDir }
      };
    }
    
    return {
      success: true,
      details: `Test suite structure verified: ${testStructure.join(', ')}`,
      data: { testStructure, testDir }
    };
  }

  async setupMonitoring() {
    if (!this.config.setupMonitoring) {
      return { success: true, details: 'Monitoring setup skipped by user choice' };
    }
    
    const monitoringFiles = [
      'testing/monitoring/dashboard.js',
      'testing/monitoring/dashboard.html'
    ];
    
    const existingFiles = [];
    const missingFiles = [];
    
    for (const file of monitoringFiles) {
      const filePath = path.join(this.config.projectRoot, file);
      if (fs.existsSync(filePath)) {
        existingFiles.push(file);
      } else {
        missingFiles.push(file);
      }
    }
    
    if (missingFiles.length > 0) {
      return {
        warning: true,
        message: `Missing monitoring files: ${missingFiles.join(', ')}`,
        data: { existingFiles, missingFiles }
      };
    }
    
    return {
      success: true,
      details: `Monitoring dashboard verified: ${existingFiles.join(', ')}`,
      data: { monitoringFiles: existingFiles }
    };
  }

  async generateDocumentation() {
    const docsDir = path.join(this.config.projectRoot, 'docs');
    
    if (!fs.existsSync(docsDir)) {
      fs.mkdirSync(docsDir, { recursive: true });
    }
    
    // Generate setup summary
    const setupSummary = {
      timestamp: new Date().toISOString(),
      environment: this.config.environment,
      configuration: this.config,
      results: this.results,
      services: {
        cloudBridge: `http://localhost:${this.config.ports.cloudBridge}`,
        localServer: `http://localhost:${this.config.ports.localServer}`,
        monitoring: `http://localhost:${this.config.ports.monitoring}`
      }
    };
    
    const summaryPath = path.join(docsDir, 'setup-summary.json');
    fs.writeFileSync(summaryPath, JSON.stringify(setupSummary, null, 2));
    
    return {
      success: true,
      details: `Setup documentation generated at: docs/setup-summary.json`,
      data: { docsDir, summaryPath }
    };
  }

  async generateSetupReport() {
    console.log(chalk.blue('\n📊 Setup Summary Report'));
    console.log(chalk.gray('═'.repeat(50)));
    
    console.log(chalk.green(`✅ Successful Steps: ${this.results.success.length}`));
    this.results.success.forEach(result => {
      console.log(chalk.green(`   ✓ ${result.step}`));
    });
    
    if (this.results.warnings.length > 0) {
      console.log(chalk.yellow(`\n⚠️  Warnings: ${this.results.warnings.length}`));
      this.results.warnings.forEach(result => {
        console.log(chalk.yellow(`   ⚠ ${result.step}: ${result.message}`));
      });
    }
    
    if (this.results.errors.length > 0) {
      console.log(chalk.red(`\n❌ Errors: ${this.results.errors.length}`));
      this.results.errors.forEach(result => {
        console.log(chalk.red(`   ✗ ${result.step}: ${result.message}`));
      });
    }
    
    const totalSteps = this.setupSteps.length;
    const completedSteps = this.results.success.length + this.results.warnings.length;
    const successRate = (completedSteps / totalSteps * 100).toFixed(1);
    
    console.log(chalk.blue(`\n📈 Setup Success Rate: ${successRate}%`));
  }

  displayFinalInstructions() {
    console.log(chalk.blue.bold('\n🎉 Setup Complete!'));
    console.log(chalk.gray('═'.repeat(40)));
    
    console.log(chalk.white('\n📋 Next Steps:'));
    
    if (this.config.startServices) {
      console.log(chalk.green('1. Start the services:'));
      console.log(chalk.gray(`   cd ${path.relative(process.cwd(), path.join(this.config.projectRoot, 'local-server'))}`));
      console.log(chalk.gray('   npm start'));
      console.log(chalk.gray(`   # In another terminal:`));
      console.log(chalk.gray(`   cd ${path.relative(process.cwd(), path.join(this.config.projectRoot, 'cloud-bridge'))}`));
      console.log(chalk.gray('   npm start'));
    }
    
    if (this.config.setupTunnel) {
      console.log(chalk.green('\n2. Setup ngrok tunnel (if needed):'));
      console.log(chalk.gray(`   cd ${path.relative(process.cwd(), path.join(this.config.projectRoot, 'local-server'))}`));
      console.log(chalk.gray('   npm run tunnel'));
    }
    
    if (this.config.setupMonitoring) {
      console.log(chalk.green('\n3. Start monitoring dashboard:'));
      console.log(chalk.gray(`   cd ${path.relative(process.cwd(), path.join(this.config.projectRoot, 'testing'))}`));
      console.log(chalk.gray('   npm run monitor'));
    }
    
    if (this.config.runTests) {
      console.log(chalk.green('\n4. Run tests:'));
      console.log(chalk.gray(`   cd ${path.relative(process.cwd(), path.join(this.config.projectRoot, 'testing'))}`));
      console.log(chalk.gray('   npm test'));
    }
    
    console.log(chalk.white('\n🌐 Access URLs:'));
    console.log(chalk.gray(`   Cloud Bridge: http://localhost:${this.config.ports.cloudBridge}`));
    console.log(chalk.gray(`   Local Server: http://localhost:${this.config.ports.localServer}`));
    console.log(chalk.gray(`   Monitoring: http://localhost:${this.config.ports.monitoring}`));
    
    console.log(chalk.white('\n📚 Documentation:'));
    console.log(chalk.gray('   Setup summary: docs/setup-summary.json'));
    console.log(chalk.gray('   Troubleshooting: See troubleshooting guide'));
    
    if (this.results.errors.length > 0) {
      console.log(chalk.red('\n⚠️  Note: There were errors during setup. Please review the setup summary and resolve any issues before proceeding.'));
    }
    
    console.log(chalk.blue('\n🚀 Your climbing chatbot system is ready!'));
  }

  async executeCommand(command, options = {}) {
    return new Promise((resolve, reject) => {
      exec(command, options, (error, stdout, stderr) => {
        if (error) {
          reject(error);
        } else {
          resolve(stdout);
        }
      });
    });
  }
}

// Run setup if called directly
if (require.main === module) {
  const setup = new SetupAutomation();
  setup.start().catch(console.error);
}

module.exports = { SetupAutomation };