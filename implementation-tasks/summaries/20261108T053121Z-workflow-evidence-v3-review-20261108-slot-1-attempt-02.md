# workflow-evidence-v3-review-20261108 実行Summary

- Task: workflow-evidence-v3-review-20261108
- Worker: slot-1
- Attempt: b48465da-185d-4ca7-a30d-68a93bd5b08a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-08T05:31:21.791Z

## 実行結果

v4候補の読み取り専用レビューを完了した。通常の入力検証、binding、重複判定、永続化エラーの判断順とDB操作に具体的な回帰は見つからなかった。一方、Errorの形と一部の例外伝播は変わる。生の永続化詳細が利用者向け応答や診断境界に到達する証拠は確認できていない。今回の実DB検証は未実施であり、このレビューは実装の受入を意味しない。

## 変更Path

- なし

## 検証

- v4 patch、validation、製品ソースおよび現行対象ファイルのSHA-256照合: 指定されたpatch、validation、v4製品ソースのハッシュは一致。現行の対象3ファイルはmanifestのbeforeと一致した。v3とv4の製品ソースも一致した。
- v3比較結果、比較probe、v2比較詳細、v1およびrevision 1レビューの確認: 指定されたv3比較結果と両レビューのハッシュは一致。26件の個別結果とprobeの観測対象を確認した。v2にはTask／Execution getter例外について2件の不一致があり、v3では元の伝播に戻っている。
- validation.jsonと変更後テストの確認: 記録は18 pass、0 fail、0 skip。validation.json自体にはケース別結果やcompile・lintの実行ログはなく、それらの詳細を独立確認できない。依頼に従いテストとDB操作は実行していない。

## Findings

- 報告（未検証）: 観察: v4候補のsrc/control-server/persistence/workflow-evidence-repository.ts:393-490は、入力とProjectの検証、並行取得、現在generation、Execution generation、Task／Execution bindingの順を維持する。Execution generationはTask不在の判定より先に読み取られ、bindingと同一レコードの各propertyは従来と同じ短絡順に評価される。
- 報告（未検証）: 観察: 同候補:503-542は既存Evidenceを先に検索し、一致なら再利用、不一致ならidentity conflict、なければcreateする。通常の読み取り・作成失敗と読み取れないEvidence rowはunavailableとなり、外部Errorの同一メッセージだけをconflictとして信用しない。明示的なtransactionの追加・削除はなく、検索後のcreateや並行競合の構造も変わっていない。実DBでの競合・原子性は比較probeでは検証されていない。
- 報告（未検証）: 観察: Errorの公開形は変わる。現行src/control-server/persistence/workflow-evidence-repository.ts:21-55のcode、型、factory、predicateのexportが削除され、候補は同じメッセージの組み込みErrorを投げる。また現行の永続化catchは、そのfactoryが生成した識別済みErrorなら再送出するが、候補は永続化操作から投げられた例外をunavailableへ変換する。外部から旧factory製のErrorが意図的に投げられる場合は結果が変わる。src内の検索では削除されるcode／predicateの本番参照は対象repository自身以外に見つからず、これが実際の利用者に影響する証拠はない。
- 報告（未検証）: 観察: 候補:477-490のTask／Execution binding propertyのgetterが例外を投げると、その例外は変換されず伝播する。v2比較ではこれをunavailableに変えた2ケースが不一致だったが、v3／v4は現行と同じ伝播を維持する。これはprobeの人工的なgetterで確認された既存挙動であり、通常のPrisma rowで同様のgetterが生じる証拠ではない。
- 報告（未検証）: 観察と未解決: src/control-server/workflow/integration-confirmation-evidence-workflow.ts:199-221はrepositoryの例外を変換せず呼び出し元に伝える。src全体でfactory名と削除対象exportを検索した範囲では、当該factoryを起点とする本番呼び出し元は見つからなかった。runner-transport/task-transport.tsのIntegration Confirmation経路は別repositoryを使用する。したがってgetter由来の生の詳細がHTTP応答や診断ログへ到達した証拠はなく、将来の接続や動的参照を含む到達可能性は未確定。既存の漏えい可能性を今回の回帰や新たな秘匿要件として断定できない。
- 報告（未検証）: 要件: requirements/04-workflow.md:251は該当PhaseのDB保存エラーを503へ分類する修正を対象外としている。AWOP-04-12-D2はDONE条件欠落時のREVIEW／WAITINGとExecution／Snapshotに追跡可能なEvidenceを検証するTicketであり、getter例外の新規サニタイズを根拠づけない。
- 報告（未検証）: 比較の限界: 26件はcreate、duplicate、binding・入力異常、読み取り／create例外、row・Task／Execution getter、および12種類のidentity conflictを含む。probeは結果の一部ID、Error message、write回数と選択したproperty read順を比較するが、Errorのcode・型・identity、返却recordの全フィールド、実DB transactionや競合を比較しない。26件一致は完全な挙動同一性の証明ではない。
- 報告（未検証）: テストの限界: 変更後guard testはbinding拒否、短絡順、duplicate、偽装メッセージ、getter例外、異常creatorを確認する。変更後integration testは既存assertionをError messageに合わせており、実DBのDONE／Evidenceケース自体の目的は維持されている。具体的な未検証範囲は、並行create時の一意制約と実DBでの保存結果、および実consumer接続時のエラー境界である。過去のD2 DB成功は今回の候補の検証結果ではない。

## Follow-up

- 候補適用後、専用テストDBで対象D2 integration testをskipなしで実行し、必要な並行重複・永続化結果を確認する。
- Workflow Evidence factoryを本番経路に接続する際は、その呼び出し元からHTTP・診断境界までの例外処理を確認する。現時点では漏えいの実証や新たな仕様要求として扱わない。
