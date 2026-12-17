import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { ErrorPanel } from '@/components/errors/error-panel';
import { NotationBlock } from '@/components/markdown/notation-block';
import { notationReferences } from '@/components/markdown/notation-references';
import { getTutorialRevisionQueryOptions } from '@/features/tutorials/api/get-revision';
import { routeId } from '@/utils/pagination';

export default function TutorialNotationRoute() {
  const params = useParams();
  const tutorialId = routeId(params.id);
  const revisionId = routeId(params.revisionId);
  const occurrence = routeId(params.occurrence);
  const revision = useQuery({
    ...getTutorialRevisionQueryOptions(revisionId),
    enabled: tutorialId !== null && revisionId !== null && occurrence !== null,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
  });
  if (tutorialId === null || revisionId === null || occurrence === null)
    return <ErrorPanel error={new Error('Invalid tutorial or revision ID.')} />;
  if (revision.isPending || revision.fetchStatus !== 'idle')
    return <p role="status">Loading revision...</p>;
  if (revision.isError) return <QueryFeedback query={revision} />;
  const snapshot = revision.data;
  if (snapshot.id !== revisionId || snapshot.tutorialId !== tutorialId)
    return (
      <ErrorPanel
        error={new Error('This revision does not belong to this tutorial.')}
      />
    );
  const reference = notationReferences(snapshot.body)[occurrence - 1];
  if (
    !reference ||
    reference.id.toLowerCase() !== params.scoreId?.toLowerCase()
  )
    return (
      <ErrorPanel
        error={new Error('This notation does not belong to this revision.')}
      />
    );
  return (
    <>
      <h1>Notation</h1>
      <p>
        <Link to={`/tutorials/${tutorialId}/revisions/${snapshot.id}`}>
          Revision{' '}
          {snapshot.version === null ? snapshot.status : `v${snapshot.version}`}
        </Link>
      </p>
      <NotationBlock
        key={`${snapshot.id}:${occurrence}`}
        id={reference.id}
        options={reference.options}
      />
    </>
  );
}
