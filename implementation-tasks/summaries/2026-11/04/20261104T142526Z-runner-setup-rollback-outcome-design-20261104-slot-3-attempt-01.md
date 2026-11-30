# runner-setup-rollback-outcome-design-20261104 実行Summary

- Task: runner-setup-rollback-outcome-design-20261104
- Worker: slot-3
- Attempt: 087fabcb-d8d0-4e8c-b8c8-13c1ff07fcf8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T14:25:26.982Z

## 実行結果

Runner認証、Repository設定、Availabilityの拒否経路を追跡し、SAVEPOINTを用いる候補と検証順序を整理した。Prisma interactive transaction内でのSAVEPOINT操作とrollback確認の成否は、指定範囲のローカル証拠だけでは確定できないため、実装可能と断定せずpartialとする。ファイル変更、テスト、DB接続は行っていない。

## 変更Path

- なし

## 検証

- 指定されたソース、要件、Ticket、Summary、package.jsonおよび該当階層の指示ファイルの読み取り: 完了。実行・テスト・外部接続は禁止されているため行っていない。

## Findings

- 報告（未検証）: 観察 — 認証: src/control-server/runner-transport/runner-authentication.ts:1113 のverifyDeviceInTransactionは、まずRunnerへの同値UPDATE fenceを取得し、Credential形式、RunnerのCredential一覧、origin、HMAC、状態、失効日時、有効期限を検査する。次に対象Credentialへの同値UPDATE fenceを取り、Runner Ownerと状態を再読込する。失敗時にもRunner fence、場合によってはCredential fenceが先行する。DB読取、時計、HMAC、行の不整合は認証失敗とは区別されunavailableとなる。lockUsableRunner、activeCredential、ownerForRunnerは他の認証経路でも使われるため、共有ヘルパーの意味を無条件に変えてはならない。
- 報告（未検証）: 観察 — Setup: src/control-server/runner-transport/runner-repository-setup.ts:64 はSerializable transaction内で認証し、正常拒否をSymbol throwでrollbackしている。CATALOGは認証後にMembershipとProject・有効Repositoryを読み、権限のないProjectを除外する。TASK_READ_CONTEXTは認可後にRunnerBindingを読み、拒否まで業務上の変更はない。AUTHORIZEはMembership同値UPDATE fence、認可、Repository同値UPDATE fence、Repository読取の順で、権限不足・不存在・無効を拒否する。その後に時刻検査とauthorizeRepositoryForDeviceOwnerInTransactionを呼ぶ。後者は実変更を行い得るため、その途中の失敗を通常returnへ変えてはならない。対象外の依存実装は読取許可範囲にないため、内部の全mutationと例外発生点は未確認。
- 報告（未検証）: 観察 — Availability: src/control-server/runner-transport/runner-availability.ts:185 は認証後、Runner fenceと読取、Owner検査、Membership fence・認可、Repository／RunnerBinding／RepositoryRunnerBinding fenceと読取を順に行う。RECONCILEではさらにRestoreGenerationとSessionへのfence、読取、世代・接続・heartbeat検査を行う。これらの正常拒否より前に業務状態の変更はなく、末尾のRunner updateが実変更である。cleanup不許可は拒否ではなくPAUSEDの結果となり、変更不要なら既存値を返す。Webのread/changeは別経路なので互換性を維持する必要がある。
- 報告（未検証）: 観察 — HTTP: src/app/api/runner/v1/repository-bindings/route-implementation.ts:15 は成功200、認証401、権限403、対象404、競合409、その他503を返す。src/app/api/runner/v1/availability/route-implementation.ts:4 は同じ認証401とAvailabilityの403／404／409、その他503を返す。両方とも不正入力400、no-storeを維持する。Availabilityは現在、認証エラーのWeakSet identityと別のError.message判定に依存する。
- 報告（未検証）: 観察 — transactionの証拠: prisma/schema.prisma:6 はPostgreSQL、package.jsonはPrisma 6.17.1を指定する。src/control-server/runner-transport/transaction-retry.ts:13 はSerializable interactive transaction全体を最大3回試し、SetupはTASK_READ_CONTEXTだけ競合時に最大3回試す。Ticketは専用DBで過去にrollback・競合・失効raceが成功したと記録するが、その記録は今回の変更案の検証ではない。既存ローカル証拠から、Prismaがinteractive callback内のSAVEPOINT、ROLLBACK TO、RELEASEを許し、エラー後にも同一connection上で期待どおり扱うことは確認できない。
- 報告（未検証）: 提案 — 型: verifyDeviceInTransactionだけをPromise<{kind:'VERIFIED'; principal: RunnerProjectScopePrincipalVerification} | {kind:'AUTHENTICATION_FAILED'}>に変更し、検証済みprincipalの既存private brandと全認証条件を維持する。正常なCredential拒否のみ明示的な値とし、DB・時計・HMAC等の障害は例外のまま伝播する。共有ヘルパーは他呼出元を壊さないよう、そのまま残すか、共有内部処理を明示結果に分離して既存呼出元を適切に適応する。任意例外のcodeやmessageを読んで401へ変換しない。
- 報告（未検証）: 提案 — rollback候補: 各interactive transactionの最初に固定名SAVEPOINTを作り、正常拒否は型付きの内部結果としてcallback内で受け、ROLLBACK TO SAVEPOINTとRELEASEをともにawaitして成功確認後にだけ拒否結果をreturnする。外側は$transaction自体のresolve後だけその結果をHTTPへ渡す。これによりfenceを含むsavepoint以降を戻し、後続のcommitも確認できる設計となる。SAVEPOINT作成、rollback、release、commitのいずれかが失敗した場合は拒否を確定せず503等の障害とし、外側で保存した拒否値だけを根拠に失敗を分類しない。Prismaでの許容性と実DB挙動が未検証のため、採用前に専用DBで確認が必須。
- 報告（未検証）: 比較 — callbackから単に拒否値を返す方式は、同値UPDATEもPostgreSQL上の書込みであり、将来または既存の下位処理の実変更もcommitし得るため、全失敗経路で安全とはいえない。汎用例外をthrowし外側のフラグだけで拒否と判定する方式は、transaction終了・rollback失敗と意図した拒否を区別できない。例外identityや任意のerror fieldによる判定も指定条件に反する。通常拒否をすべて最初の実変更前に移動する方式は、既存のfence順序・競合安全性を維持できることと下位認可関数が書込み後に拒否しないことの証明が必要で、現在の読取範囲では成立を確認できない。
- 報告（未検証）: 提案 — 実装順序: 1) 認証の正常拒否だけを型付き結果にし、既存認証の他入口とprivate brandを保持する。2) Setupのtransaction callbackをSUCCESS／AUTHENTICATION_FAILED／ACCESS_DENIED／NOT_FOUND／CONFLICTの内部結果にし、認証・認可・fence順序を変えず、正常拒否を検証済みsavepoint rollbackに集約する。Repository binding依存の認可・競合例外は、その発生位置と識別方法を許可された追加scopeで調べ、実変更後のものもrollback成功後にのみ対応する結果へ変換する。未知の例外は伝播する。3) Availability device経路と必要なscope/session helperを型付き結果にし同じrollback規律を適用、routeで従来のHTTPコードへ写像する。Web read/changeの既存契約は維持する。4) 既存の競合retry回数・対象、完全な再認証、idempotency、lock順序を保つ。影響範囲は少なくとも両transport、両route、対応fakeテストであり、下位binding実装と関連テストの読取・変更には追加scopeが必要。
- 報告（未検証）: 提案 — 検証: fakeでは各認証拒否点、fence順序、各setup・availability拒否、型付き401／403／404／409と障害503、rollbackまたはrelease失敗、transaction commit失敗、未知例外、下位処理が書込み後に失敗するケースを確認する。成功・同一AUTHORIZE再送、手動pause維持、TASK_READ_CONTEXTとAvailabilityの既存retryも確認する。fakeの成功をDB保証とは扱わない。後続の専用PostgreSQL DBではSAVEPOINT操作をPrisma 6.17.1 interactive transactionで実証し、書込み後の正常拒否・rollback失敗時の非成功応答、永続行の不変、同一IDへの再送収束、Credential失効・Runner削除・Membership脱退・Repository無効化との並行race、Serializable競合を検証する。テスト対象やCI条件の詳細は今回許可されたread scope外で未確認。

## Follow-up

- 実装前に、Repository bindingとProject認可の依存実装、対応unit／integrationテストおよびCI設定の追加読取scopeを許可する。
- 専用テストDBを使う後続作業で、Prisma interactive transaction内のSAVEPOINT／ROLLBACK TO／RELEASEと、失敗時の結果を検証する。今回の制約ではDB接続・テストは実行できない。
