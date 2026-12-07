/**
 * 准确性检查注册表（规格第 7 节）。新增检查器在 ACCURACY_CHECKS 中登记。
 */
import type { LibraryIndex } from '../library';
import type { NodeIndex } from '../node-index';
import type { BindableProperty, CheckTarget, Finding } from '../types';
import { colorOverrideCheck } from './color-override';
import { colorRoleCheck } from './color-role';
import { darkModeCheck } from './dark-mode';
import { radiusFitCheck } from './radius-fit';
import { referenceTierCheck } from './reference-tier';
import { spacingRoleCheck } from './spacing-role';
import { typeScaleCheck } from './type-scale';

export type CheckContext = {
  target: CheckTarget;
  library: LibraryIndex;
  nodes: NodeIndex;
};

export type AccuracyCheck = {
  id: string;
  run(props: BindableProperty[], ctx: CheckContext): Finding[] | Promise<Finding[]>;
};

export const ACCURACY_CHECKS: AccuracyCheck[] = [
  darkModeCheck,
  colorRoleCheck,
  colorOverrideCheck,
  referenceTierCheck,
  spacingRoleCheck,
  radiusFitCheck,
  typeScaleCheck,
];
