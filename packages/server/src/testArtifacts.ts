import {
  Entity as EntityServer,
  EntityInvalidDataError,
  HttpError,
  acceptStateFromClient,
  sendStateToClient,
} from '@nymphjs/nymph';
import { Entity } from '@nymphjs/client';

export interface EmployeeBaseData<T> {
  name?: string;
  id?: number;
  title?: string;
  department?: string;
  subordinates?: T[];
  salary?: number;
  current?: boolean;
  startDate?: number;
  endDate?: number;
  phone?: string;

  building?: string;

  thing?: string;
  other?: string;
}

export interface EmployeeModelData extends EmployeeBaseData<EmployeeModel> {}

const IS_MANAGER = true;

export interface EmployeeModel extends EmployeeModelData {}

/**
 * This class is a test class that extends the Entity class.
 */
export class EmployeeModel extends EntityServer<EmployeeModelData> {
  static ETYPE = 'employee';
  static class = 'Employee';

  protected $clientEnabledMethods = [
    '$testMethodStateless',
    '$testMethod',
    '$throwError',
    '$throwHttpError',
    '$throwHttpErrorWithDescription',
  ];
  public static clientEnabledStaticMethods = [
    'testStatic',
    'testStaticIterable',
    'testStaticIterableAbort',
    'throwErrorStatic',
    'throwErrorStaticIterable',
  ];
  protected $protectedTags = ['employee'];
  protected $allowlistTags? = ['boss', 'bigcheese'];
  protected $allowlistData? = [
    'name',
    'id',
    'title',
    'department',
    'subordinates',
    'salary',
    'current',
    'startDate',
    'endDate',
    'phone',
    'manager',
    'building',
  ];

  constructor() {
    super();

    this.$addTag('employee');
    this.current = true;
    this.startDate = Date.now();
    this.subordinates = [];
    if (!IS_MANAGER) {
      this.$privateData.push('salary');
    }
  }

  public async $save() {
    // Validate employee data.
    const error = new EntityInvalidDataError('Invalid entity data.');
    if (this.name == null || this.name === '') {
      error.addField('name');
    }
    if (this.title == null || this.title === '') {
      error.addField('title');
    }
    if (this.startDate == null) {
      error.addField('startDate');
    }
    if (error.getFields().length) {
      throw error;
    }
    // Generate employee ID.
    if (this.id == null) {
      this.id = (await this.$nymph.newUID('employee')) ?? undefined;
    }
    return await super.$save();
  }

  public $testMethodStateless(value: number) {
    if (this.title === 'Hello from Client') {
      throw new Error("Client data accepted when it shouldn't be.");
    }
    this.title = 'Hello from Server';
    return value + 1;
  }

  @acceptStateFromClient
  @sendStateToClient
  public $testMethod(value: number) {
    if (this.title !== 'Hello from Client') {
      throw new Error('Client data not accepted when it should be.');
    }
    this.title = 'Hello from Server';
    return value + 2;
  }

  public static testStatic(value: number) {
    return value * 2;
  }

  public static *testStaticIterable(value: number) {
    yield value + 1;
    yield value + 2;
    yield value + 3;
  }

  public static *testStaticIterableAbort(): Iterator<number, void, boolean> {
    let aborted = yield 1;

    if (!aborted) {
      throw new Error(
        "testStaticIterableAbort wasn't aborted after the first iteration.",
      );
    }
  }

  public static throwErrorStatic() {
    throw new BadFunctionCallError('This function only throws errors.');
  }

  public static *throwErrorStaticIterable() {
    yield 1;
    throw new BadFunctionCallError(
      'This function throws errors after the first iteration.',
    );
  }

  public $throwError() {
    throw new BadFunctionCallError('This function only throws errors.');
  }

  public $throwHttpError() {
    throw new HttpError('A 501 HTTP error.', 501);
  }

  public $throwHttpErrorWithDescription() {
    throw new HttpError('A 512 HTTP error.', 512, 'Some Error');
  }

  public static inaccessibleMethod() {
    return true;
  }
}

export class BadFunctionCallError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BadFunctionCallError';
  }
}

export interface EmployeeData extends EmployeeBaseData<Employee> {}

export interface Employee extends EmployeeData {}

export class Employee extends Entity<EmployeeData> {
  // The name of the server class
  public static class = 'Employee';

  constructor() {
    super();

    this.$addTag('employee');
    this.current = true;
    this.subordinates = [];
  }

  $testMethod(value: number) {
    this.title = 'Hello from Client';
    return this.$serverCall('$testMethod', [value], {
      pushState: true,
      pullState: true,
    });
  }

  $testMethodStateless(value: number) {
    this.title = 'Hello from Client';
    return this.$serverCall('$testMethodStateless', [value]);
  }

  $throwError() {
    return this.$serverCall('$throwError', []);
  }

  $throwHttpError() {
    return this.$serverCall('$throwHttpError', []);
  }

  $throwHttpErrorWithDescription() {
    return this.$serverCall('$throwHttpErrorWithDescription', []);
  }

  static testStatic(value: number) {
    return this.serverCallStatic('testStatic', [value]);
  }

  static testStaticIterable(value: number) {
    return this.serverCallStaticIterator('testStaticIterable', [value]);
  }

  static testStaticIterableAbort() {
    return this.serverCallStaticIterator('testStaticIterableAbort', []);
  }

  static throwErrorStatic() {
    return this.serverCallStatic('throwErrorStatic', []);
  }

  static throwErrorStaticIterable() {
    return this.serverCallStaticIterator('throwErrorStaticIterable', []);
  }

  static inaccessibleMethod() {
    return this.serverCallStatic('inaccessibleMethod', []);
  }
}

export interface RestrictedModelData {
  name: string;
}

export interface RestrictedModel extends RestrictedModelData {}

/**
 * This class is a test class that extends the Entity class.
 */
export class RestrictedModel extends EntityServer<RestrictedModelData> {
  static ETYPE = 'restricted';
  static class = 'Restricted';

  public static clientEnabled = false;

  constructor() {
    super();

    this.name = '';
  }

  public async $save() {
    // Validate entity data.
    const error = new EntityInvalidDataError('Invalid entity data.');
    if (this.name == null || this.name === '') {
      error.addField('name');
    }
    if (error.getFields().length) {
      throw error;
    }
    return await super.$save();
  }

  $testMethod(value: string) {
    return value;
  }

  public static testStatic(value: number) {
    return value;
  }
}

export interface RestrictedData {
  name: string;
}

export interface Restricted extends RestrictedData {}

export class Restricted extends Entity<RestrictedData> {
  // The name of the server class
  public static class = 'Restricted';

  constructor() {
    super();

    this.name = '';
  }

  $testMethod(value: number) {
    return this.$serverCall('$testMethod', [value]);
  }

  static testStatic(value: number) {
    return this.serverCallStatic('testStatic', [value]);
  }
}

export interface PubSubDisabledModelData {
  name: string;
}

export interface PubSubDisabledModel extends PubSubDisabledModelData {}

/**
 * This class is a test class that extends the Entity class.
 */
export class PubSubDisabledModel extends EntityServer<PubSubDisabledModelData> {
  static ETYPE = 'pubsub_disabled';
  static class = 'PubSubDisabled';

  public static pubSubEnabled = false;

  constructor() {
    super();

    this.name = '';
  }

  public async $save() {
    // Validate entity data.
    const error = new EntityInvalidDataError('Invalid entity data.');
    if (this.name == null || this.name === '') {
      error.addField('name');
    }
    if (error.getFields().length) {
      throw error;
    }
    return await super.$save();
  }
}

export interface PubSubDisabledData {
  name: string;
}

export interface PubSubDisabled extends PubSubDisabledData {}

export class PubSubDisabled extends Entity<PubSubDisabledData> {
  // The name of the server class
  public static class = 'PubSubDisabled';

  constructor() {
    super();

    this.name = '';
  }
}
