import './styles.css';

/**
 * Main application class
 */
class HuijiTableEditor {
  private container: HTMLElement;

  constructor(containerId: string) {
    const element = document.getElementById(containerId);
    if (!element) {
      throw new Error(`Element with id "${containerId}" not found`);
    }
    this.container = element;
    this.init();
  }

  private init(): void {
    this.container.innerHTML = '<h1>Huiji Table Editor</h1>';
    this.container.classList.add('huiji-table-editor');

    // Example of ES5-compatible code
    const button = document.createElement('button');
    button.textContent = 'Click me!';
    button.className = 'editor-button';

    // Using traditional function for ES5 compatibility
    const self = this;
    button.addEventListener('click', function () {
      self.handleButtonClick();
    });

    this.container.appendChild(button);
  }

  private handleButtonClick(): void {
    console.log('Button clicked!');
    alert('Hello from Huiji Table Editor!');
  }

  public destroy(): void {
    this.container.innerHTML = '';
  }
}

// Export for global usage in ES5 environments
(window as any).HuijiTableEditor = HuijiTableEditor;

export default HuijiTableEditor;
