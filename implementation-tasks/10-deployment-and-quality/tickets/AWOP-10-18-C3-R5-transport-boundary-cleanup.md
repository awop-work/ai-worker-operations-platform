# AWOP-10-18-C3-R5: Transport Contract／Store境界整理

- 状態：DONE
- 優先度：P2
- 見積もり：1.5人日
- 対応要件：なし（既存AWOP-05-05 Transport契約とRunner安全境界の保守性整理）
- 親チケット：AWOP-10-18
- 関連Ticket：AWOP-10-18-C3-R4、AWOP-10-18-C3-F1、AWOP-05-05-C0
- 依存：AWOP-10-18-C3-R4の受入済みSnapshot、AWOP-10-18-C3-F1とAWOP-05-05-C0の受入済み契約

## 目的

`transport-session.ts`のactive Session／queue／message orchestrationをFacadeとして維持しながら、Facadeが所有している公開Error／Contractとrotation-storeの定義を、依存方向が一方向になる内部Moduleへ整理する。`transport-session-protocol.ts`と`transport-session-authority.ts`からFacadeへのruntime import cycleをなくし、Sessionの認証・restore generation・stale Session拒否・rotation冪等性を変えない。

## Write Scope

- `src/local-runner/transport-session.ts`
- `src/local-runner/transport-session-protocol.ts`
- `src/local-runner/transport-session-authority.ts`
- `src/local-runner/transport-session-contract.ts`（必要な新規内部Contract Module）
- `src/local-runner/transport-session-rotation-store.ts`（必要な新規内部Store Module）
- `tests/unit/awop-05-05-transport-session/`（境界整理に必要な既存Testまたは追加Testだけ）
- `tests/integration/awop-05-05-transport-session.test.ts`（境界整理に必要な最小更新だけ）
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-R5/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/credential-lifecycle.ts`、`heartbeat-lease.ts`、`execution-slots-queue.ts`、`analysis-draft-transport.ts`、`src/shared/`、Schema／Migration、Package／CI、公開要件、Ticket状態は変更しない。既存の公開Facadeから利用される型・Error・alias・StoreのExportは維持し、別の互換Layerや重複型を追加しない。

## 対象

- [x] Transportの公開Error／Contract、rotation-store interface／in-memory implementationの所有Moduleを責務に沿って整理する
- [x] `transport-session.ts`を公開入口として維持し、既存Callerのimportと公開alias／re-exportを壊さない
- [x] protocol／authority／contract／storeからFacadeへのruntime importをなくし、依存方向を一方向へ整理する
- [x] active Session、restore generation、Credential／Project authorization、rotation replay／idempotencyの順序と非Secret record境界を保持する
- [x] 既存TransportのUnit／Integration Testと公開Facade／adapterの実行経路を、同じ契約のまま確認する

## 対象外

- Sessionのconnect／disconnect、messageの認証・認可、Heartbeat／Lease、Credential lifecycleの挙動変更
- 公開Transport Contract、Error code、Error message、Schema、Migration、外部HTTPS／WSS wireの変更
- Credential plaintext、Keychain query、OS Error、Raw Payloadの保存・出力追加
- `credential-lifecycle.ts`、他のLocal Runner Facade、無関係なTest／設定／依存Packageの変更
- 行数だけを理由にしたSession coreの別Class化、不要な抽象化、全体回帰Commandの反復

## 受け入れ条件

- [x] `transport-session.ts`が従来の公開Facadeとして全既存Callerから解決し、公開Error／type／alias／Store Exportに意図しない破壊的変更がない
- [x] `transport-session.ts`、`transport-session-protocol.ts`、`transport-session-authority.ts`間のruntime import cycleがなく、Contract／Storeの依存方向が一方向である
- [x] Session coreのactive Session、queue、current-session／restore-generation検証、Credential／Project gate、stale channel cleanupを同じ順序で保持する
- [x] rotation recordがrunner binding、handle、phase／status、restore generation、request idだけを必要範囲で扱い、Credential plaintextと秘密metadataを保持しない
- [x] reconnect、stale Session、invalid message、rotation finalize／abort／resolveのidempotencyとfail-closed挙動に回帰がない
- [x] 変更はWrite Scope内に限られ、不要な再Export、互換Layer、重複型、依存Packageが増えていない
- [x] Summaryに移動した責務、依存方向、維持した不変条件、Caller／Test Evidence、未分割のSession coreを記録する

## 検証

- [x] `npm run typecheck:runner`
- [x] `npm run typecheck:spikes`または変更されたTransport Testを含む同等の局所Typecheck
- [x] `npm run build:runner:compiled`およびTestを含む必要なcompiled build
- [x] Transport SessionのUnit／Integration compiled Test、公開Facade／adapter import smoke、stale／rotation否定Test
- [x] 変更Pathのtarget ESLintと`git diff --check`
- [x] runtime import graphを`rg`等で確認し、Facadeを経由するcycleが残っていないことを記録する

## 実装メモ

行数削減ではなく、Error／Contract／StoreのData ownershipと依存方向を整理するTicketである。Sessionの状態遷移を別Ownerへ複製しない。新Moduleは必要最小限とし、既存公開入口を保つためのre-exportはFacadeに限定する。既存Testのimport変更が不要ならTestを変更しない。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Snapshot：C3-R4受入済みSnapshot
- 起点：C3-R4で`transport-session.ts`とprotocol／authority間のruntime import cycleが確認され、Contract／Store境界の整理候補として分離された。Invite Mail境界のR6とはWrite Scopeを重複させない。

## Coordinator受入Evidence

- Report：`implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-R5/attempt-01/coordination-report.json`
- Summary：`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-R5/20260904T070047Z-worker-1.md`
- Reportの変更Pathと実差分を突合し、R5の変更が`transport-session.ts`、`transport-session-protocol.ts`、`transport-session-authority.ts`、新規Contract／rotation-store Module、R5 Summaryに限られることを確認した。作業ツリーに存在するR6のInvite Mail差分はR5の受入対象として扱わず、変更しない。
- Facadeの公開Export identity、既存Caller、Session／restore generation／Credential／Project gate、stale Session cleanup、rotationの非Secret・冪等境界を確認し、protocol／authority／contract／storeからFacadeへのruntime import cycleが除去されていることを確認した。
- `npm run typecheck:runner`、`npm run typecheck:spikes`、`npm run build:runner:compiled`、`npm run build:spikes:compiled`、Transport Unit 24件、Integration 2件、target ESLint、public import smoke、runtime graph確認、`git diff --check`が成功した。全体Full Checkは既存Integration Gate／PR CIへ委譲する。
