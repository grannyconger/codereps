/**
 * Blockly toolbox configuration and custom block registration.
 * Styled after Code.org App Lab.
 * Renderer: Zelos (set in BlocklyWorkspace.tsx inject options).
 *
 * This file does NOT import Blockly directly — Blockly is passed in at
 * runtime — so it is safe to import on the server side.
 */

// ─── Constants ────────────────────────────────────────────────────────────────

/**
 * JavaScript operator precedence, mirroring Blockly's Order enum exactly.
 * These are stable ECMAScript spec constants and have no Blockly dependency.
 */
const ORDER = {
  ATOMIC: 0,          // literals, parenthesized expressions
  MEMBER: 1,          // .x  [x]
  FUNCTION_CALL: 2,   // f(…)
  POSTFIX: 3,         // x++  x--
  UNARY: 4,           // !x  -x  typeof  void  delete
  EXPONENTIATION: 5,  // **
  MULTIPLICATION: 6,  // *  /  %
  ADDITION: 7,        // +  -
  RELATIONAL: 9,      // <  <=  >  >=  in  instanceof
  EQUALITY: 10,       // ==  !=  ===  !==
  LOGICAL_AND: 14,    // &&
  LOGICAL_OR: 15,     // ||
  ASSIGNMENT: 17,     // =  +=  -=  …
  NONE: 99,
} as const;

/** Palette colors matching Code.org App Lab's block categories. */
const COLOR = {
  VARIABLES: '#7B4FA6', // purple
  LISTS:     '#7B4FA6', // purple (same as Variables)
  LOGIC:     '#4B9CD3', // blue
  LOOPS:     '#5C9E5C', // green
  FUNCTIONS: '#5C9E5C', // green
  MATH:      '#E6A020', // orange
  TEXT:      '#7B4FA6', // purple (text/output)
  EVENTS:    '#F5A623', // yellow-orange
} as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Convert a raw user-typed name to a valid JS identifier. */
function safeName(raw: string, fallback = 'x'): string {
  const s = (raw || fallback).replace(/[^a-zA-Z0-9_$]/g, '_');
  return /^\d/.test(s) ? `_${s}` : s || fallback;
}

// ─── Toolbox ──────────────────────────────────────────────────────────────────

export const toolboxConfig = {
  kind: 'categoryToolbox',
  contents: [

    // ── Variables ────────────────────────────────────────────────────────────
    {
      kind: 'category',
      name: 'Variables',
      colour: COLOR.VARIABLES,
      contents: [
        {
          kind: 'block',
          type: 'cdo_declare_assign',
          inputs: {
            VALUE: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        { kind: 'block', type: 'cdo_declare' },
        {
          kind: 'block',
          type: 'cdo_assign',
          inputs: {
            VALUE: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        { kind: 'block', type: 'variables_get' },
      ],
    },

    // ── Lists ─────────────────────────────────────────────────────────────────
    {
      kind: 'category',
      name: 'Lists',
      colour: COLOR.LISTS,
      contents: [
        { kind: 'block', type: 'cdo_create_list' },
        {
          kind: 'block',
          type: 'cdo_list_access',
          inputs: {
            INDEX: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        { kind: 'block', type: 'cdo_list_length' },
        {
          kind: 'block',
          type: 'cdo_append_item',
          inputs: {
            ITEM: { block: { type: 'text', fields: { TEXT: '' } } },
          },
        },
        {
          kind: 'block',
          type: 'cdo_insert_item',
          inputs: {
            INDEX: { block: { type: 'math_number', fields: { NUM: 0 } } },
            ITEM:  { block: { type: 'text', fields: { TEXT: '' } } },
          },
        },
        {
          kind: 'block',
          type: 'cdo_remove_item',
          inputs: {
            INDEX: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        {
          kind: 'block',
          type: 'cdo_console_log',
          inputs: {
            MESSAGE: { block: { type: 'text', fields: { TEXT: '' } } },
          },
        },
        { kind: 'block', type: 'cdo_str_length' },
        { kind: 'separator' },
        {
          kind: 'block',
          type: 'cdo_list_set',
          inputs: {
            INDEX: { block: { type: 'math_number', fields: { NUM: 0 } } },
            VALUE: { block: { type: 'text', fields: { TEXT: '' } } },
          },
        },
        { kind: 'block', type: 'cdo_get_column' },
      ],
    },

    // ── Logic ─────────────────────────────────────────────────────────────────
    {
      kind: 'category',
      name: 'Logic',
      colour: COLOR.LOGIC,
      contents: [
        { kind: 'block', type: 'controls_if' },
        { kind: 'block', type: 'controls_if', extraState: { hasElse: true } },
      ],
    },

    // ── Loops ─────────────────────────────────────────────────────────────────
    {
      kind: 'category',
      name: 'Loops',
      colour: COLOR.LOOPS,
      contents: [
        { kind: 'block', type: 'controls_for' },
        { kind: 'block', type: 'controls_forEach' },
        { kind: 'block', type: 'controls_whileUntil' },
        { kind: 'block', type: 'controls_repeat_ext' },
      ],
    },

    // ── Functions ─────────────────────────────────────────────────────────────
    {
      kind: 'category',
      name: 'Functions',
      colour: COLOR.FUNCTIONS,
      custom: 'PROCEDURE',
    },

    // ── Math / Operators ──────────────────────────────────────────────────────
    {
      kind: 'category',
      name: 'Math',
      colour: COLOR.MATH,
      contents: [
        // Literal value blocks — needed to fill VALUE inputs
        { kind: 'block', type: 'math_number' },
        { kind: 'block', type: 'text' },
        { kind: 'separator' },
        // Arithmetic
        {
          kind: 'block', type: 'cdo_add',
          inputs: {
            A: { block: { type: 'math_number', fields: { NUM: 0 } } },
            B: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        {
          kind: 'block', type: 'cdo_subtract',
          inputs: {
            A: { block: { type: 'math_number', fields: { NUM: 0 } } },
            B: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        {
          kind: 'block', type: 'cdo_multiply',
          inputs: {
            A: { block: { type: 'math_number', fields: { NUM: 0 } } },
            B: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        {
          kind: 'block', type: 'cdo_divide',
          inputs: {
            A: { block: { type: 'math_number', fields: { NUM: 0 } } },
            B: { block: { type: 'math_number', fields: { NUM: 1 } } },
          },
        },
        { kind: 'separator' },
        // Comparisons
        {
          kind: 'block', type: 'cdo_eq',
          inputs: {
            A: { block: { type: 'math_number', fields: { NUM: 0 } } },
            B: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        {
          kind: 'block', type: 'cdo_neq',
          inputs: {
            A: { block: { type: 'math_number', fields: { NUM: 0 } } },
            B: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        {
          kind: 'block', type: 'cdo_gt',
          inputs: {
            A: { block: { type: 'math_number', fields: { NUM: 0 } } },
            B: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        {
          kind: 'block', type: 'cdo_gte',
          inputs: {
            A: { block: { type: 'math_number', fields: { NUM: 0 } } },
            B: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        {
          kind: 'block', type: 'cdo_lt',
          inputs: {
            A: { block: { type: 'math_number', fields: { NUM: 0 } } },
            B: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        {
          kind: 'block', type: 'cdo_lte',
          inputs: {
            A: { block: { type: 'math_number', fields: { NUM: 0 } } },
            B: { block: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        { kind: 'separator' },
        // Boolean operators
        {
          kind: 'block', type: 'cdo_and',
          inputs: {
            A: { block: { type: 'logic_boolean', fields: { BOOL: 'TRUE' } } },
            B: { block: { type: 'logic_boolean', fields: { BOOL: 'TRUE' } } },
          },
        },
        {
          kind: 'block', type: 'cdo_or',
          inputs: {
            A: { block: { type: 'logic_boolean', fields: { BOOL: 'FALSE' } } },
            B: { block: { type: 'logic_boolean', fields: { BOOL: 'FALSE' } } },
          },
        },
        {
          kind: 'block', type: 'cdo_not',
          inputs: {
            A: { block: { type: 'logic_boolean', fields: { BOOL: 'TRUE' } } },
          },
        },
        { kind: 'separator' },
        {
          kind: 'block', type: 'cdo_random',
          inputs: {
            MIN: { block: { type: 'math_number', fields: { NUM: 1 } } },
            MAX: { block: { type: 'math_number', fields: { NUM: 10 } } },
          },
        },
      ],
    },

    // ── Events ────────────────────────────────────────────────────────────────
    {
      kind: 'category',
      name: 'Events',
      colour: COLOR.EVENTS,
      contents: [
        { kind: 'block', type: 'cdo_on_event' },
        { kind: 'block', type: 'cdo_get_text' },
        { kind: 'block', type: 'cdo_get_number' },
      ],
    },
  ],
};

// ─── Block registration ───────────────────────────────────────────────────────

/**
 * Register all custom blocks and their JavaScript generators.
 * Must be called client-side after dynamically importing Blockly.
 * Idempotent — safe to call multiple times.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerCustomBlocks(Blockly: any, javascriptGenerator: any): void {
  // Guard: if first custom block is already registered, bail out.
  if (Blockly.Blocks['cdo_declare_assign']) return;

  // ── Variables ──────────────────────────────────────────────────────────────

  /**
   * var x = VALUE
   * Uses FieldVariable so it integrates with Blockly's variable system and
   * shows up in variables_get dropdowns automatically.
   */
  Blockly.Blocks['cdo_declare_assign'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField('var')
        .appendField(new Blockly.FieldVariable('x'), 'VAR')
        .appendField('=');
      this.appendValueInput('VALUE');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR.VARIABLES);
      this.setTooltip('Declare a variable and give it a starting value.');
    },
  };
  javascriptGenerator.forBlock['cdo_declare_assign'] = function (block: any, generator: any): string {
    const varName = generator.getVariableName(block.getFieldValue('VAR'));
    const value = generator.valueToCode(block, 'VALUE', ORDER.ASSIGNMENT) || '0';
    return `var ${varName} = ${value};\n`;
  };

  /**
   * var x
   * Declares a variable without assigning a value.
   */
  Blockly.Blocks['cdo_declare'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField('var')
        .appendField(new Blockly.FieldVariable('x'), 'VAR');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR.VARIABLES);
      this.setTooltip('Declare a variable without assigning a value.');
    },
  };
  javascriptGenerator.forBlock['cdo_declare'] = function (block: any, generator: any): string {
    const varName = generator.getVariableName(block.getFieldValue('VAR'));
    return `var ${varName};\n`;
  };

  /**
   * x = VALUE
   * Assigns a value to an already-declared variable.
   */
  Blockly.Blocks['cdo_assign'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField(new Blockly.FieldVariable('x'), 'VAR')
        .appendField('=');
      this.appendValueInput('VALUE');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR.VARIABLES);
      this.setTooltip('Change the value stored in a variable.');
    },
  };
  javascriptGenerator.forBlock['cdo_assign'] = function (block: any, generator: any): string {
    const varName = generator.getVariableName(block.getFieldValue('VAR'));
    const value = generator.valueToCode(block, 'VALUE', ORDER.ASSIGNMENT) || '0';
    return `${varName} = ${value};\n`;
  };

  // ── Lists ──────────────────────────────────────────────────────────────────

  /**
   * var myList = []
   * Creates an empty list (array).
   * Uses FieldTextInput so students type the list name directly,
   * matching Code.org App Lab's approach.
   */
  Blockly.Blocks['cdo_create_list'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField('var')
        .appendField(new Blockly.FieldTextInput('myList'), 'NAME')
        .appendField('= [ ]');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR.LISTS);
      this.setTooltip('Create a new empty list.');
    },
  };
  javascriptGenerator.forBlock['cdo_create_list'] = function (block: any): string {
    const name = safeName(block.getFieldValue('NAME'), 'myList');
    return `var ${name} = [];\n`;
  };

  /**
   * myList [ INDEX ]   →   myList[0]
   * Value block: returns the element at INDEX.
   */
  Blockly.Blocks['cdo_list_access'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField(new Blockly.FieldTextInput('myList'), 'LIST')
        .appendField('[');
      this.appendValueInput('INDEX');
      this.appendDummyInput().appendField(']');
      this.setInputsInline(true);
      this.setOutput(true, null);
      this.setColour(COLOR.LISTS);
      this.setTooltip('Get the item at INDEX in the list (0 = first item).');
    },
  };
  javascriptGenerator.forBlock['cdo_list_access'] = function (block: any, generator: any): [string, number] {
    const list = safeName(block.getFieldValue('LIST'), 'myList');
    const index = generator.valueToCode(block, 'INDEX', ORDER.MEMBER) || '0';
    return [`${list}[${index}]`, ORDER.MEMBER];
  };

  /**
   * myList .length   →   myList.length
   * Value block: returns the number of items in the list.
   */
  Blockly.Blocks['cdo_list_length'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField(new Blockly.FieldTextInput('myList'), 'LIST')
        .appendField('.length');
      this.setOutput(true, 'Number');
      this.setColour(COLOR.LISTS);
      this.setTooltip('Get the number of items in the list.');
    },
  };
  javascriptGenerator.forBlock['cdo_list_length'] = function (block: any): [string, number] {
    const list = safeName(block.getFieldValue('LIST'), 'myList');
    return [`${list}.length`, ORDER.MEMBER];
  };

  /**
   * appendItem ( myList , ITEM )   →   myList.push(item)
   * Adds ITEM to the end of the list.
   * Generates .push() so exercise check "contains push" passes.
   */
  Blockly.Blocks['cdo_append_item'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField('appendItem(')
        .appendField(new Blockly.FieldTextInput('myList'), 'LIST')
        .appendField(',');
      this.appendValueInput('ITEM');
      this.appendDummyInput().appendField(')');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR.LISTS);
      this.setTooltip('Add an item to the end of a list.');
    },
  };
  javascriptGenerator.forBlock['cdo_append_item'] = function (block: any, generator: any): string {
    const list = safeName(block.getFieldValue('LIST'), 'myList');
    const item = generator.valueToCode(block, 'ITEM', ORDER.FUNCTION_CALL) || '""';
    return `${list}.push(${item});\n`;
  };

  /**
   * insertItem ( myList , INDEX , ITEM )   →   myList.splice(i, 0, item)
   * Inserts ITEM at position INDEX, shifting later elements right.
   */
  Blockly.Blocks['cdo_insert_item'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField('insertItem(')
        .appendField(new Blockly.FieldTextInput('myList'), 'LIST')
        .appendField(',');
      this.appendValueInput('INDEX');
      this.appendDummyInput().appendField(',');
      this.appendValueInput('ITEM');
      this.appendDummyInput().appendField(')');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR.LISTS);
      this.setTooltip('Insert an item at a specific position in a list.');
    },
  };
  javascriptGenerator.forBlock['cdo_insert_item'] = function (block: any, generator: any): string {
    const list  = safeName(block.getFieldValue('LIST'), 'myList');
    const index = generator.valueToCode(block, 'INDEX', ORDER.FUNCTION_CALL) || '0';
    const item  = generator.valueToCode(block, 'ITEM',  ORDER.FUNCTION_CALL) || '""';
    return `${list}.splice(${index}, 0, ${item});\n`;
  };

  /**
   * removeItem ( myList , INDEX )   →   myList.splice(i, 1)
   * Removes the item at INDEX from the list.
   */
  Blockly.Blocks['cdo_remove_item'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField('removeItem(')
        .appendField(new Blockly.FieldTextInput('myList'), 'LIST')
        .appendField(',');
      this.appendValueInput('INDEX');
      this.appendDummyInput().appendField(')');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR.LISTS);
      this.setTooltip('Remove the item at a specific position from a list.');
    },
  };
  javascriptGenerator.forBlock['cdo_remove_item'] = function (block: any, generator: any): string {
    const list  = safeName(block.getFieldValue('LIST'), 'myList');
    const index = generator.valueToCode(block, 'INDEX', ORDER.FUNCTION_CALL) || '0';
    return `${list}.splice(${index}, 1);\n`;
  };

  /**
   * console.log ( MESSAGE )
   */
  Blockly.Blocks['cdo_console_log'] = {
    init(this: any) {
      this.appendDummyInput().appendField('console.log(');
      this.appendValueInput('MESSAGE');
      this.appendDummyInput().appendField(')');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR.TEXT);
      this.setTooltip('Print a value to the browser console.');
    },
  };
  javascriptGenerator.forBlock['cdo_console_log'] = function (block: any, generator: any): string {
    const msg = generator.valueToCode(block, 'MESSAGE', ORDER.FUNCTION_CALL) || '""';
    return `console.log(${msg});\n`;
  };

  /**
   * STRING .length   →   "hello".length
   * Value block: returns the character count of a string.
   */
  Blockly.Blocks['cdo_str_length'] = {
    init(this: any) {
      this.appendValueInput('STRING');
      this.appendDummyInput().appendField('.length');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(COLOR.TEXT);
      this.setTooltip('Get the number of characters in a string.');
    },
  };
  javascriptGenerator.forBlock['cdo_str_length'] = function (block: any, generator: any): [string, number] {
    const str = generator.valueToCode(block, 'STRING', ORDER.MEMBER) || '""';
    return [`${str}.length`, ORDER.MEMBER];
  };

  /**
   * myList [ INDEX ] = VALUE   →   myList[0] = "new value";
   * Statement block: replaces the item at INDEX with VALUE.
   */
  Blockly.Blocks['cdo_list_set'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField(new Blockly.FieldTextInput('myList'), 'LIST')
        .appendField('[');
      this.appendValueInput('INDEX');
      this.appendDummyInput().appendField('] =');
      this.appendValueInput('VALUE');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR.LISTS);
      this.setTooltip('Replace the item at a specific index in a list.');
    },
  };
  javascriptGenerator.forBlock['cdo_list_set'] = function (block: any, generator: any): string {
    const list  = safeName(block.getFieldValue('LIST'), 'myList');
    const index = generator.valueToCode(block, 'INDEX', ORDER.MEMBER) || '0';
    const value = generator.valueToCode(block, 'VALUE', ORDER.ASSIGNMENT) || '""';
    return `${list}[${index}] = ${value};\n`;
  };

  /**
   * getColumn ( "dataset" , "column" )   →   getColumn("dataset", "column")
   * Code.org App Lab: pulls a dataset column as a list.
   */
  Blockly.Blocks['cdo_get_column'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField('getColumn(')
        .appendField(new Blockly.FieldTextInput('dataset'), 'DATASET')
        .appendField(',')
        .appendField(new Blockly.FieldTextInput('column'), 'COLUMN')
        .appendField(')');
      this.setOutput(true, null);
      this.setColour(COLOR.LISTS);
      this.setTooltip('Get a column from an imported dataset as a list (Code.org App Lab).');
    },
  };
  javascriptGenerator.forBlock['cdo_get_column'] = function (block: any): [string, number] {
    const dataset = block.getFieldValue('DATASET');
    const column  = block.getFieldValue('COLUMN');
    return [`getColumn("${dataset}", "${column}")`, ORDER.FUNCTION_CALL];
  };

  // ── Math / Operators ───────────────────────────────────────────────────────
  // Each operator is its own puzzle-piece value block, Code.org App Lab style.

  function defBinaryOp(
    type: string,
    op: string,
    outputType: string | null,
    inputOrder: number,
    outputOrder: number,
    colour: string,
    tooltip: string,
  ) {
    Blockly.Blocks[type] = {
      init(this: any) {
        this.appendValueInput('A');
        this.appendDummyInput().appendField(op);
        this.appendValueInput('B');
        this.setInputsInline(true);
        this.setOutput(true, outputType);
        this.setColour(colour);
        this.setTooltip(tooltip);
      },
    };
    javascriptGenerator.forBlock[type] = function (block: any, generator: any): [string, number] {
      const a = generator.valueToCode(block, 'A', inputOrder) || '0';
      const b = generator.valueToCode(block, 'B', inputOrder) || '0';
      return [`${a} ${op} ${b}`, outputOrder];
    };
  }

  // Arithmetic (orange, output: number)
  defBinaryOp('cdo_add',      '+',  null,     ORDER.ADDITION,       ORDER.ADDITION,       COLOR.MATH, 'Add two values.');
  defBinaryOp('cdo_subtract', '-',  'Number', ORDER.ADDITION,       ORDER.ADDITION,       COLOR.MATH, 'Subtract B from A.');
  defBinaryOp('cdo_multiply', '*',  'Number', ORDER.MULTIPLICATION, ORDER.MULTIPLICATION, COLOR.MATH, 'Multiply two numbers.');
  defBinaryOp('cdo_divide',   '/',  'Number', ORDER.MULTIPLICATION, ORDER.MULTIPLICATION, COLOR.MATH, 'Divide A by B.');

  // Comparison (orange, output: boolean)
  defBinaryOp('cdo_eq',  '==', 'Boolean', ORDER.EQUALITY,   ORDER.EQUALITY,   COLOR.MATH, 'True if A equals B.');
  defBinaryOp('cdo_neq', '!=', 'Boolean', ORDER.EQUALITY,   ORDER.EQUALITY,   COLOR.MATH, 'True if A does not equal B.');
  defBinaryOp('cdo_gt',  '>',  'Boolean', ORDER.RELATIONAL, ORDER.RELATIONAL, COLOR.MATH, 'True if A is greater than B.');
  defBinaryOp('cdo_gte', '>=', 'Boolean', ORDER.RELATIONAL, ORDER.RELATIONAL, COLOR.MATH, 'True if A is greater than or equal to B.');
  defBinaryOp('cdo_lt',  '<',  'Boolean', ORDER.RELATIONAL, ORDER.RELATIONAL, COLOR.MATH, 'True if A is less than B.');
  defBinaryOp('cdo_lte', '<=', 'Boolean', ORDER.RELATIONAL, ORDER.RELATIONAL, COLOR.MATH, 'True if A is less than or equal to B.');

  // Boolean (orange, output: boolean)
  defBinaryOp('cdo_and', '&&', 'Boolean', ORDER.LOGICAL_AND, ORDER.LOGICAL_AND, COLOR.MATH, 'True if both A and B are true.');
  defBinaryOp('cdo_or',  '||', 'Boolean', ORDER.LOGICAL_OR,  ORDER.LOGICAL_OR,  COLOR.MATH, 'True if A or B (or both) are true.');

  /** ! A   →   !A */
  Blockly.Blocks['cdo_not'] = {
    init(this: any) {
      this.appendDummyInput().appendField('!');
      this.appendValueInput('A').setCheck('Boolean');
      this.setInputsInline(true);
      this.setOutput(true, 'Boolean');
      this.setColour(COLOR.MATH);
      this.setTooltip('Logical NOT — reverses true/false.');
    },
  };
  javascriptGenerator.forBlock['cdo_not'] = function (block: any, generator: any): [string, number] {
    const a = generator.valueToCode(block, 'A', ORDER.UNARY) || 'false';
    return [`!${a}`, ORDER.UNARY];
  };

  /**
   * randomNumber ( MIN , MAX )
   * Returns a random integer between MIN and MAX inclusive.
   */
  Blockly.Blocks['cdo_random'] = {
    init(this: any) {
      this.appendDummyInput().appendField('randomNumber(');
      this.appendValueInput('MIN');
      this.appendDummyInput().appendField(',');
      this.appendValueInput('MAX');
      this.appendDummyInput().appendField(')');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(COLOR.MATH);
      this.setTooltip('Pick a random whole number from MIN to MAX (inclusive).');
    },
  };
  javascriptGenerator.forBlock['cdo_random'] = function (block: any, generator: any): [string, number] {
    const min = generator.valueToCode(block, 'MIN', ORDER.FUNCTION_CALL) || '1';
    const max = generator.valueToCode(block, 'MAX', ORDER.FUNCTION_CALL) || '10';
    return [
      `Math.floor(Math.random() * (${max} - ${min} + 1)) + ${min}`,
      ORDER.FUNCTION_CALL,
    ];
  };

  // ── Events ─────────────────────────────────────────────────────────────────

  /**
   * onEvent ( "id" , "click" , function() { BODY } )
   * Attaches an event handler to a UI element by ID.
   */
  Blockly.Blocks['cdo_on_event'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField('onEvent(')
        .appendField(new Blockly.FieldTextInput('button1'), 'ID')
        .appendField(',')
        .appendField(
          new Blockly.FieldDropdown([
            ['click',     'click'],
            ['change',    'change'],
            ['mouseover', 'mouseover'],
            ['keydown',   'keydown'],
            ['keyup',     'keyup'],
          ]),
          'TYPE',
        )
        .appendField(', function() {');
      this.appendStatementInput('BODY').setCheck(null);
      this.appendDummyInput().appendField('})');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR.EVENTS);
      this.setTooltip('Run code when an event happens on a UI element.');
    },
  };
  javascriptGenerator.forBlock['cdo_on_event'] = function (block: any, generator: any): string {
    const id   = block.getFieldValue('ID');
    const type = block.getFieldValue('TYPE');
    const body = generator.statementToCode(block, 'BODY') || '';
    return `onEvent("${id}", "${type}", function() {\n${body}});\n`;
  };

  /**
   * getText ( "id" )   →   getText("id")
   * Returns the text content of a UI element.
   */
  Blockly.Blocks['cdo_get_text'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField('getText(')
        .appendField(new Blockly.FieldTextInput('input1'), 'ID')
        .appendField(')');
      this.setOutput(true, 'String');
      this.setColour(COLOR.EVENTS);
      this.setTooltip('Get the text value of a UI element by its ID.');
    },
  };
  javascriptGenerator.forBlock['cdo_get_text'] = function (block: any): [string, number] {
    const id = block.getFieldValue('ID');
    return [`getText("${id}")`, ORDER.FUNCTION_CALL];
  };

  /**
   * getNumber ( "id" )   →   Number(getText("id"))
   * Returns the numeric value of a UI element.
   */
  Blockly.Blocks['cdo_get_number'] = {
    init(this: any) {
      this.appendDummyInput()
        .appendField('getNumber(')
        .appendField(new Blockly.FieldTextInput('input1'), 'ID')
        .appendField(')');
      this.setOutput(true, 'Number');
      this.setColour(COLOR.EVENTS);
      this.setTooltip('Get the numeric value of a UI element by its ID.');
    },
  };
  javascriptGenerator.forBlock['cdo_get_number'] = function (block: any): [string, number] {
    const id = block.getFieldValue('ID');
    return [`Number(getText("${id}"))`, ORDER.FUNCTION_CALL];
  };
}
