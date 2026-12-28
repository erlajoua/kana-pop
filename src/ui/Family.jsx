import React from 'react';
import { FAMILIES } from '../conf.js';

export const Family = ({ script }) => <span className={`family of-${script}`}>{FAMILIES[script]}</span>;
