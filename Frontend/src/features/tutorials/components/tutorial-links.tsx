import { Fragment } from 'react';
import { Link } from 'react-router';

import { lookupLabel } from '@/utils/lookup';

import type { TutorialLink } from '../types/tutorial';

export function TutorialLinks({ tutorials }: { tutorials: TutorialLink[] }) {
  return tutorials.length
    ? tutorials.map((tutorial, index) => (
        <Fragment key={tutorial.id}>
          {index > 0 && ', '}
          <Link to={`/tutorials/${tutorial.id}`}>{lookupLabel(tutorial)}</Link>
        </Fragment>
      ))
    : '\u2014';
}
