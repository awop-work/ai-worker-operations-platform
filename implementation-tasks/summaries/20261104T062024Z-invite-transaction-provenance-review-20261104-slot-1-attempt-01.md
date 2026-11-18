# invite-transaction-provenance-review-20261104 実行Summary

- Task: invite-transaction-provenance-review-20261104
- Worker: slot-1
- Attempt: f889adbc-72a4-4c1d-a51c-082f9471fa77
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T06:20:24.473Z

## 実行結果

既存の境界だけでは、真正なDB競合と任意の依存先が投げた例外を確実に区別できません。コールバック起因の失敗を分離することでコミット時の失敗を識別する設計は可能ですが、その判定にはPrismaトランザクション実行元の信頼をcompositionと呼び出し元で確立する必要があります。指定された読み取り範囲だけではその前提とHTTP応答の全経路を証明できません。

## 変更Path

- なし

## 検証

- 指定範囲の現行ソース、テスト、要件、Ticket、およびgit show HEADによる比較: 静的に確認。指示に従いテスト、DB、ネットワーク、実装は実行していません。

## Findings

- 報告（未検証）: 観察: 本番compositionはcreateInviteLifecycleにaudit portと通常のrepositoryを渡しますが、transactionRunnerとtransactionRepositoryFactoryは指定しません。そのためLifecycleの既定値はclient.$transactionとtransaction-bound Prisma repositoryです。ただしcomposition自身もclientを引数で受け取るため、この範囲だけでは実行時clientが改変・差し替え不能なPrisma所有物とは証明できません（src/auth/invite-production-composition.ts:17、:33、src/control-server/invite/invite-lifecycle.ts:391）。
- 報告（未検証）: 観察: issueはtransaction-bound repository.issueのinvite.create、検証、audit appendを実行します。reissueはpendingのfindFirst、repository.readのfindUnique、必要ならrevokeまたはexpire、replacementのinvite.create、audit appendを実行します。revoke・decline・expireはそれぞれtransitionとaudit appendを実行します。transitionはfindUnique、条件付きupdateMany、更新後findUniqueであり、bound factoryは内部transactionを開始せず同じtransaction clientを使います（src/control-server/invite/invite-lifecycle.ts:413、:461、:571、:616、:650、src/control-server/persistence/invite-repository.ts:625、:835）。
- 報告（未検証）: 観察: HEADと現行のどちらでも、createのP2034はrepositoryのstore-unavailableへ変換され、reissueのreadのP2034も同様です。pending findFirstとaudit appendのP2034もそれぞれ非競合エラーに包まれます。transitionの3つのDB操作でP2034が発生するとrepositoryがnullに変換するためLifecycleの競合判定には到達せず、通常のnull経路になります。HEADの該当箇所はinvite-repository.ts:650-680、:686-696、:769-837とinvite-lifecycle.ts:337-365、:942-951、現行はinvite-repository.ts:691-700、:704-751とinvite-lifecycle.ts:273-299、:843-850です。
- 報告（未検証）: 観察: コールバックを通過した後など、transactionRunnerの拒否値としてLifecycleに届くP2034について、HEADはLifecycleErrorとRepositoryErrorを先に扱った後、codeを安全に読み取り競合エラーにします。現行はPrismaClientKnownRequestErrorのinstanceofとcodeでCONFLICTを返し、その他を汎用persistence errorにします（HEAD invite-lifecycle.ts:327-335、:879-901、現行同ファイル:269-270、:787-803）。DB操作時とcommit時の双方のP2034が一律にLifecycleへ届くという前回Summaryの記述は、既定repositoryのcatchを考慮すると成立しません。
- 報告（未検証）: 観察: 現行のinstanceofは出所の証明になりません。普通のオブジェクトやnative ErrorのprototypeをPrismaエラーのprototypeに設定しcodeを付ければ偽装可能です。公開constructorで作った本物の型のインスタンスも任意の依存先が投げられます。ProxyのgetPrototypeOf trapやcode getterは検査中にthrowでき、現行のcatch節から生の例外が漏れ得ます。try/catchは漏出を防げますが、由来を認証しません。repositoryのcodeだけの判定も偽装可能です。
- 報告（未検証）: 観察: 単体テストは注入されたrunnerがcallbackを実行せずにPrismaエラーを投げる場合と、メモリsnapshotを復元してcallback後に投げる場合を扱います。これはテストdoubleの能力を示し、Prismaのcommit失敗や実DB rollbackの証明ではありません（tests/unit/invite-lifecycle.test.ts:337、:414-472）。実DB統合テストは環境条件でskipされ得ます（tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:20）。
- 報告（未検証）: 提案: 信頼できるPrisma所有の実行境界を別途確立できるなら、callback全体を内側で捕捉して非競合失敗として再throwし、rollbackを維持する。外側ではcallbackが正常終了した後の、信頼された$transaction自身の拒否だけを安全に検査する。これなら既存のfindFirst・audit・create・readの非競合扱い、およびtransitionのnull扱いを変更せず、commit時のP2034を競合にできる。callbackから投げた値の形やidentity registryへの依存は不要だが、任意に注入可能なrunnerや偽clientを信頼済みとして扱ってはならない。
- 報告（未検証）: 未解決: 公開factoryのclientとtransactionRunnerは注入可能であり、callbackを正常終了させた後に偽P2034を投げるrunnerを、Lifecycle内部の値検査だけで正規Prismaと区別できません。信頼境界を限定する契約・compositionの証拠が必要です。またHTTP routeは指定read scope外のため、現行およびHEADの409・503への変換を独立に確認できません。要件とTicketはaudit失敗時の部分commit防止を要求しますが、findFirstやauditのP2034を409に変更する根拠は確認できません（requirements/02-project-access.md:4.2、implementation-tasks/02-project-access/tickets/AWOP-02-05-D1-invite-lifecycle.md）。
- 報告（未検証）: 提案する直接検証: 信頼済み境界のcommit時P2034と非P2034、callback内の偽装prototype・native Error・throwing Proxy/getter・注入factory/port例外、既定repositoryのcreate/read/transitionとfindFirst/auditの各P2034を区別して検証する。rollbackとメール未送信は実DBの競合・audit失敗テストで確認し、HTTP 409・503は許可されたroute範囲で検証する。

## Follow-up

- Prisma clientの生成・所有箇所と対象HTTP routeを読み取り範囲に追加し、信頼済み実行境界と409・503の変換を確認する。
