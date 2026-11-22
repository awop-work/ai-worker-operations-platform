# test-audit-control-plane-batch-174 実行Summary

- Task: test-audit-control-plane-batch-174
- Worker: slot-3
- Attempt: 1b4c04d9-e4b0-4600-b6e1-016756fa6428
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:31:18.916Z

## 実行結果

静的監査。18個のtest宣言が20ケースを登録する：project-list 5宣言・5ケース、project-repository 7宣言・9ケース、project-scope-runner 6宣言・6ケース。主分類はA 12、D 6、U 2、B/C/E/F 0。Dは通常CIでの未実行を示し、テスト内容の価値とは重複する。実行・変更は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象3ファイル、tsconfig各種、package.json、.github/workflows/ci.yml、compiled test runner、関連要件と実装: 宣言・ループ展開とCI発見経路を照合。テスト、ビルド、外部接続は指示により未実行。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:33-39 → package.json:51-53 → scripts/quality/run-compiled-tests.ts:44-60,71-86,98-125。tsconfig.repository-remaining.json:81-82 はlist/repositoryを明示的に出力対象とし、database-gate-test-paths.ts:11-13,126-152 の除外はintegrationのみなので、これら14ケースはビルド成功後のregular checkで発見対象となる。実際のCI実行結果は未確認。
- 報告（未検証）: project-scope-runnerは tsconfig.repository-remaining.json:33-105、tsconfig.control-plane-tests.json:38-160、tsconfig.repository-maintenance.json:28-37、tsconfig.json:31-38 の対象に含まれず、対象testファイルへのimportも検索で見つからない。クリーンなCIビルドでは生成されずregular checkにも含まれない。6ケースすべてD。別途直接実行できないという意味ではない。
- 報告（未検証）: requirements/02-project-access.md:38,48-52,69-89,105-107 は複数Project、作成者Admin、現在のMembershipとRole、Runner本人の確認を要求する。requirements/10-deployment-and-quality.md:134 は復旧後の旧状態失効を要求する。Aは対象境界に重要な検出があるという静的判断であり、他の全テストとの完全な非重複を証明したものではない。B/Eには一致する代替の具体的証拠が必要なため該当なしとした。
- 報告（未検証）: tests/unit/project-list-read-model.test.ts:195 A — returns only active memberships for the canonical session User: 本人のACTIVEのみを返し他ユーザー・LEFT・REVOKEDを除外、返却フィールドと凍結を検査。query select/orderの一部は実装詳細だが、認可と公開形状の検出価値が主。
- 報告（未検証）: tests/unit/project-list-read-model.test.ts:274 A — rejects an authenticated Session whose User differs from the canonical row: 偽装Userとcanonical rowの不一致を空配列にしMembership検索しない。
- 報告（未検証）: tests/unit/project-list-read-model.test.ts:300 A — returns the same empty shape for an invalid filter or inactive Session: REVOKED sessionで空配列かつMembership検索なし。ただし不正filterも同じREVOKED sessionで試すため、filter検証を削除しても拒否され得る。不正filter単独の検出は証明できない。
- 報告（未検証）: tests/unit/project-list-read-model.test.ts:325 A — rejects expired and stale-generation Sessions before Membership lookup: idle expiryと現在generation不一致による空配列・検索なしを検査。absolute-expired例ではidle expiryも既に過ぎておりabsolute expiry単独の回帰は検出できない。call orderは補助的な実装詳細。
- 報告（未検証）: tests/unit/project-list-read-model.test.ts:374 A — a concurrent idle extension preserves the authenticated project list: canonical expiryの延長なら一覧を返し、認証projectionより短縮された場合は拒否する。
- 報告（未検証）: tests/unit/project-repository.test.ts:342 A — project creation commits Project, Admin Membership, Repository, and audit together: 作成結果・Admin・Repository・監査event・同一fake transactionを検査。fake transactionのため実DBのcommit/rollbackは証明しない。
- 報告（未検証）: tests/unit/project-repository.test.ts:388 U — project creation accepts the bigint restore generation supplied by an authenticated Session: bigint入力成功とauditへnumber転換を検査。他の安定テストが同一の入力境界と出力まで代替するか未確認。
- 報告（未検証）: tests/unit/project-repository.test.ts:404 A — project creation can omit Repository registration: repositoryなし作成、Admin作成、null返却、監査transactionを検査。
- 報告（未検証）: tests/unit/project-repository.test.ts:429 U — the same User can create independent Projects without cross-project records: 同一Userの2 Projectについてmembership/repositoryの紐付けとaudit contextを検査。同一境界の十分な代替の有無は未確定。
- 報告（未検証）: tests/unit/project-repository.test.ts:458 A — a project failure rolls back every Project-owned row: failurePoint=project、拒否と3種類のfake rowが空、auditなし。
- 報告（未検証）: tests/unit/project-repository.test.ts:458 A — a membership failure rolls back every Project-owned row: failurePoint=membership、Project作成後の拒否とfake row rollback、auditなし。
- 報告（未検証）: tests/unit/project-repository.test.ts:458 A — a repository failure rolls back every Project-owned row: failurePoint=repository、Projectとmembership後の拒否とfake row rollback、recording sinkへの先行audit呼出し1回を検査。sinkはtransactionalではないためaudit rollback自体は未検証。
- 報告（未検証）: tests/unit/project-repository.test.ts:471 A — an audit append failure rolls back Project, Admin Membership, and Repository: audit sink failureでfake rowが空となることを検査。例外の種類を指定しないので、別の早期失敗でも通過し得る。
- 報告（未検証）: tests/unit/project-repository.test.ts:484 A — generation and input boundaries reject unsafe or unissued creation requests: stale generation、未発行context、余分なprojectId、改行名、ローカルpath形式repository識別子、SYSTEM actorを個別に拒否し、Project未作成を検査。
- 報告（未検証）: tests/unit/project-repository.test.ts:457-469 の動的登録パラメータは project、membership、repository の3値。1宣言から3 runtime cases。失敗ケースはfake snapshot rollbackに依存し、実Prismaの原子性を保証しない。src/control-server/persistence/project-repository.ts:769-773,806-810,838-876 はcompact fake向け分岐と本番境界の違いを示す。
- 報告（未検証）: tests/unit/project-scope-runner.test.ts:212 D — connects current Runner scope reads to the common D0 ALLOWED result: 正常なprincipal、project context、operation、generationを検査する意図。実行されれば重要な認可経路の価値がある。
- 報告（未検証）: tests/unit/project-scope-runner.test.ts:226 D — Runner creation operations allow Member without an additional role and deny Viewer: Member/Admin許可、追加Roleの有無、LEFT/Viewer拒否を検査する意図。requirements/02-project-access.md:83-89に対応。
- 報告（未検証）: tests/unit/project-scope-runner.test.ts:250 D — rejects stale, revoked, cross-owner, and cross-project reads while ignoring legacy custom values: Runner失効、session CLOSED/OFFLINE、stale generation、bindingのowner/project不一致、LEFT拒否およびlegacy permission値を無視する許可を検査する意図。
- 報告（未検証）: tests/unit/project-scope-runner.test.ts:284 D — rejects forged capability, operation, record, and credential-bearing inputs without reading: 偽造principal、未知operation、cross-project record、余分なcredentialを拒否し、server readなしを検査する意図。verifier.callsは実装順序にも依存。
- 報告（未検証）: tests/unit/project-scope-runner.test.ts:319 D — rejects a verified cross-owner projection before any Project read can authorize it: 検証済みでもcanonical Runner owner不一致なら拒否し、3 readを検査する意図。read回数は実装詳細。
- 報告（未検証）: tests/unit/project-scope-runner.test.ts:330 D — does not reuse an existing capability after the 05-side verifier revokes it: 同じcapabilityの初回許可後、verifierをDENIEDに変更して再利用を拒否する意図。
- 報告（未検証）: 分類の限界: DとA相当の内容価値は排他的ではない。特にscope-runnerの6ケースを不要と判定したのではなく、CI登録漏れを示す。B/E/Fや完全な重複・廃止の判断は証拠不足で行っていない。指定baseline 926772ffe2e8b13644de942190671860012db6c7と現在HEADの一致は、利用可能な読み取りツールではGit履歴を検証していない。開始時提供スナップショットは926772fを示す。

## Follow-up

- なし
