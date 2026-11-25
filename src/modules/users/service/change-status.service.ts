// src\modules\users\service\change-status.service.ts

import type { ChangeStatus, FindTarget, GetRank, SetStatus } from '../contract/admin.contract.js';

export const changeStatus =
    ({ getRank, findTarget, setStatus }: { getRank: GetRank; findTarget: FindTarget; setStatus: SetStatus }): ChangeStatus =>
        async (actorId, username, status) => {
            const [actorRank, target] = await Promise.all([getRank(actorId), findTarget(username)]);
            if (!target) return 'not-found';
            if ((await getRank(target.id)) >= actorRank) return 'rank';

            await setStatus(target.id, status);
            return 'ok';
        };