# native-error-remaining-queue-review-20261102 実行Summary

- Task: native-error-remaining-queue-review-20261102
- Worker: slot-1
- Attempt: 9d78c73b-a14f-4c0b-9fc4-4af6321b466f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:37:30.788Z

## 実行結果

指定された5ファイルのSHA-256はすべて契約の値と一致した。SchedulerとWaiting Resumeのエラーは直接の組み込みErrorへの変更候補だが、全ての診断経路を追跡しきれていないため、安全性の確定には追加調査が必要。QueueValidationErrorの発行元識別は本番のcatchで使われるため維持が必要。

## 変更Path

- なし

## 検証

- shasum -a 256 <指定された5ファイル>: 全5ファイルが指定ハッシュと一致。
- rg と対象箇所の読み取り: 生成、参照、主な捕捉、テスト、および関連要件を静的に調査。契約に従いテスト、変更、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測: src/shared/error-family.ts はWeakSetによる発行元識別を提供し、指定があればError.nameを設定する。生成された各エラーに独自のcauseは設定されていない。識別は同一メタデータを持つ別のErrorとは一致しない。
- 報告（未検証）: 観測: src/control-server/task-assignment/queue/queue-contract.ts のQueueValidationErrorはcode QUEUE_INPUT_INVALIDを持つ。queue-repository.ts:1119、1229、1342、1386、1467、1488では発行元ガードに一致するエラーをそのまま再送出し、その他をrepository invariantに変換する。したがって単純なnew Errorへの置換は捕捉結果を変える。tests/unit/awop-06-queue-conflict-projection-guard.test.ts:27はcodeを検証する。提案: 発行元識別とcodeを維持する。
- 報告（未検証）: 観測: QueueDependencyCycleErrorはqueue-ordering.ts:199で循環時にcodeと凍結されたcycleを付けて生成する。tests/unit/awop-06-05-queue-ordering.test.ts:337は循環を拒否する動作をガードで検証する。ガード以外のcode・cycle消費者と、evaluateQueueから上位診断までの経路は十分に追跡できていない。提案: 循環拒否は維持し、メタデータ削除は保留する。
- 報告（未検証）: 観測: queue-scheduler.ts:35、521のFairSchedulerValidationErrorとOperationQueueValidationErrorは各々固定code、固定message、family nameを持つ。queue-repository-operations.ts:465のscheduler選択やqueue-repository.ts:797のsafety queue構築で利用され、repositoryのcatchは未知のエラーを入力不正またはinvariantへ変換する。tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:103は不正capacityの拒否と読み取り順を検証し、容量や優先順位のテストもある。提案: 同じ固定messageのnew Errorを候補とし、repositoryの変換、復元、dispatch失敗時の動作を重点検証する。code/nameの全診断消費者は未確認のため削除は未確定。
- 報告（未検証）: 観測: waiting-resume.ts:125のWaitingTaskResumeErrorは固定codeとfieldを持ち、messageにfieldを含める。claim-reservation/claim-reservation-waiting-resume.ts:562で評価され、:801でsavepointを巻き戻し、:815以降で競合以外の未知エラーをpersistence errorへ変換する。claim-reservation-transaction-runtime.ts:22、43は例外のcode、message、causeを汎用的に検査するため、変更後も現在の固定messageを維持し、競合として誤認させない必要がある。tests/integration/awop-06-08-resume-priority-execution.test.ts:731以降は権限拒否と無書き込みなどを検証する。提案: new Errorは候補だが、invalid入力時のrollbackと外向きpersistence errorを重点検証する。field/nameの全診断経路は未確認。
- 報告（未検証）: 観測: cancel-offline-race-recovery.ts:251のエラーは入力不正とproject mismatchのcode、field、固定形式のmessageを持つ。version conflictは同ファイル:1122で例外ではなく結果のreasonCodeとして返る。src内の直接参照ではdashboard-cancel-cleanup-read.ts:10は定数のみを使用し、評価関数の本番呼び出しは確認できなかった。tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:112はstale結果の動作、:117以降は例外の発行元とcodeを検証する。提案: 直接Errorは候補だが、例外のcode変更と結果のreasonCode変更を混同せず、project mismatchの拒否を維持する。未追跡の呼び出し・診断経路があるため確定しない。
- 報告（未検証）: 観測: queue-admission.ts:745のAdmissionRejectedErrorはrunWithAdmissionの拒否時にrejection、code、reasonCode、retryAt、nameを付ける。同関数の本番呼び出しはsrc内で見つからなかった。一方、queue-repository-operations.ts:631は別のQueueRepositoryAdmissionErrorを生成し、requirements/06-task-assignment.md:43は容量拒否時の安定した理由code、再試行時刻、部分書き込みなしを要求する。tests/unit/version-guard.test.ts:67、102はAdmissionRejectedErrorの発行元・メタデータ・Dateコピーの形状を検証するメタデータテストであり、実際の容量拒否動作の証拠ではない。提案: 両エラーを混同せず、runWithAdmissionの公開利用範囲と診断経路を確認するまでAdmissionRejectedErrorの情報を削除しない。
- 報告（未検証）: 未追跡: 全API入口からログ・監査・診断までの伝播、循環検出の全本番呼び出し、プロトコル利用側、正式Ticket・ADR、およびDB上の競合試験。したがって上記候補は調査結果であり、認可、監査、プライバシー、並行性を含む変更の安全性を承認する結論ではない。

## Follow-up

- 各候補について残る本番呼び出しと汎用的なcode、message、name、field、cause、ログ・監査消費を追跡し、必要なメタデータを確定する。
- 変更する場合は対象の不正入力・循環拒否に加え、repositoryのエラー変換、savepoint rollback、認可失効時の無書き込み、scheduler復元を検証する。DB統合テストの実行可否とskipを明示する。
