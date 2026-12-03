# AWOP-10-35 実行Summary

- Worker: Coordinator
- Attempt: 一覧外の独自Constructor調査
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-10-26T14:58:00Z

## 調査結果

従来の標準的な所有者Graphだけでは、`Object.assign`で組み立てたConstructorや、関数・Callback内の定義を取りこぼしていた。Coordinatorは、Prototype操作と実際の関数定義を組み合わせて検出する読み取り専用の構文検査を用意し、strict型検査を通してから実行した。4つのRuntime Repositoryの、追跡中および無視対象でない未追跡のTypeScript／TSX 1,781ファイルを対象にした。Class宣言・式は0件だった。

実装中の単体テスト71所有者の旧形式は、この時点の構文検査では見つからなくなっていた。ただしWorkerは実行中であり、振る舞いの維持や検証完了を示す正式Reportとは区別する。全体の最終検査でもない。

既知の残存対象以外に、次の4件を確認した。

- `control-plane/tests/integration/awop-02-02-persistence-contract.test.ts` の`withRollback`内の`RollbackFixture`。
- `control-plane/tests/integration/awop-08-01-map-migration.test.ts` の同じ局所Error。
- `control-plane/tests/integration/prisma-table-definitions.test.ts` の同じ局所Error。
- `control-plane/tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts` のCallback内の`TransactionBoundBindingPort`。

3つのErrorは独自の名前・Codeを持たず、実際のCallerは引数なしで生成した同じObjectを投げ、`error === rollbackError`で照合する。通常の`Error`を現在と同じ「作業の完了後」に生成すれば、独自Constructorを残す必要はない。作業より前への生成の移動、Invocation間の共有、例外の握りつぶしは行わない。残るPortは、捕捉した入力と戻り値を保持する3つのAsync Methodを、通常の型付きObjectにできる。Transactionの受渡し、非公開情報を含めない検査、既存Assertionを保持する。

4件は既存4ファイルに限定した別作業として登録した。先行するError移行と重なる2ファイルでは、その修正を保持してから局所部分を変更する。専用DBの条件・後始末・Isolation・skip／failの判定は変更しない。局所HelperはDB ModuleをImportせず、注入したTransaction I/Oによる変更前後比較を行い、実DBによるRollback確認は最後のGateに残す。

## 継続事項

結合テスト42所有者は、元の126 Method、Getterの現在値参照、2つの実際のMethod GenericとTransaction成功後の状態反映を確認し、計画を具体化した。テスト用Error 22系統、追加4件、Provider監査Errorの局所修正も、必要な計画・割当の準備を継続している。重なるControl Planeの変更は並行実行しない。

ブラウザ・Build・広範なIntegration・実DB・Native等は、全コード修正後にまとめる。ブラウザは起動していない。今回の構文検査は実行中の変更を含む途中観測であり、所有者移行・再export・判断責務の最終レビュー、現在のSourceでの必要Gate、Jevによる正式受入の代用にはしない。Commit・Push・公開・Deployは行っていない。
