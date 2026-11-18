# native-error-audit-runner-20261102 実行Summary

- Task: native-error-audit-runner-20261102
- Worker: slot-3
- Attempt: 0b4feae1-4c2a-4bdd-bb15-7b738774a155
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-01T17:56:17.054Z

## 実行結果

読み取り専用の調査で、直接 Error に置き換えられる候補を1件、実際の識別や安全なエラー分類に使われるパターンを複数確認した。ただし、全候補の呼び出し元・要件・テストの追跡は完了しておらず、依頼された網羅的な inventory ではない。

## 変更Path

- なし

## 検証

- rg --files src distribution tests -g '*.ts' -g '*.tsx' -g 'AGENTS.md' -g 'AGENTS.override.md' -g 'CLAUDE.md': runner の src、distribution、tests を列挙。対象配下に追加の AGENTS.md、AGENTS.override.md、CLAUDE.md は見つからなかった。
- rg -n 'Object\.assign\(|new (Error|TypeError|RangeError|AggregateError)|extends Error|WeakMap|WeakSet|function (is|create|make|wrap|to)\w*(Error|Failure)' src distribution -g '*.ts' -g '*.tsx' -l: 109ファイルが一致。別途 createTaggedError、isTaggedError、WeakSet、Error 構築、ガード、主要候補の参照を検索したが、全一致箇所の本文確認と分類は未完了。
- shasum -a 256 対象候補ファイル: 以下の各候補について作業ツリーの SHA256 を記録した。既存の未コミット変更を含む。
- テスト実行: 契約に従い実行していない。

## Findings

- 報告（未検証）: 観測・削除候補: src/cancel/remote-cancel-finalizer.ts:99 の RemoteCancelFinalizerError は固定メッセージだけを持ち、同ファイル内の isRemoteCancelFinalizerError は宣言以外に参照が見つからなかった。unavailable() から直接 new Error("Remote cancel Finalizer is unavailable.") を投げ、未使用の型・factory・guard・import を除く案が最小。ただし Error.name と stack の表示は変わるため、外部ログや範囲外の動的利用は未確認。SHA256: 44c4630354660874210a2b09197d1daaa2aec99fbb2c1bd1bb81bb8d46fdecaf。
- 報告（未検証）: 検証案: 上記変更では既存の remote-cancel-finalizer 関連テストで安全停止と公開されるメッセージを確認し、typecheck と git diff --check を行う。ログや Error.name を契約とする利用がないことも実装前に確認する。
- 報告（未検証）: 観測・維持すべき区別: src/tagged-error.ts:2 は WeakMap に発行した Error オブジェクトを登録し、isTaggedError は名前文字列の比較ではなく同一オブジェクトの登録を検査する。SHA256: 9cc6b180e08ed81a6806a648ebfe610ba7f655a7247ba21dd101f06dfe916e4a。
- 報告（未検証）: 観測・安全な表示: src/runtime/runner-task-read-defaults.ts:10 のタグ付き Error は、src/runtime/runner-cli-bridge.ts:142 でローカル生成の案内だけを stderr に出し、その他は汎用失敗に変換する判定に使われる。tests/unit/runner-cli-bridge.test.ts:108 には偽の name を拒否する検証がある。直接 Error と instanceof への機械的な置換は、この区別を失う。SHA256: runner-task-read-defaults.ts 412462dd027eba1686d7ad26473264b60957aa5d4abab3a2b1cfc5bb26b949dd、runner-cli-bridge.ts 79be33dfc7d0aaf4b518c35379b17813ee4b5113bacce2a460a3a52f1c14068e。
- 報告（未検証）: 観測・安全な表示: src/runtime/main.ts:1497 と :1600 は、起動失敗の案内をタグ付きの発行済み Error に限って表示する。直接 Error に変える場合は、任意の内部例外の message を露出しない別の制御フローが必要。SHA256: bec698d259a807fcf3b6ee745e6f7cb62664e1c54d63a8391b65c5b316ba7f25。
- 報告（未検証）: 観測・コードと同一性: distribution/manifest.ts:93 は WeakSet による発行済みオブジェクトの判定を行い、distribution/verifier.ts:213 は認識したエラーの code を検証結果に反映し、その他は汎用コードにする。code の値による分類とオブジェクト同一性による認識は別の動作である。SHA256: 9a49c6a25bfeda333e635545d10cb749740895670a14291795c9e77e5fd7ceb2。
- 報告（未検証）: 観測・transport: src/transport/finalizer-transport.ts:36 も WeakSet で発行済み Error を識別し、:126 と :206 で既知のエラーを再送出する。tests/transport/finalizer-transport.test.ts にはコード、偽造値、送信失敗と配信状態未確認のケースがある。requirements/09-interface-and-artifacts.md:121 は通知喪失時に実状態を確認し無条件再実行しないことを要求する。コードや識別を削る前にこの復旧経路を追跡する必要がある。SHA256: a3ab5613e99a198dc0414081c0775cc0b13caccd1011e35d1f080e80385b2249。
- 報告（未検証）: 観測・未確定候補: src/transport/transport-session-artifact.ts:24 の ArtifactSnapshotError は空メッセージで、:102 は同種だけを再送出し、それ以外を安全な失敗へ変換する。直接 Error に統一できる可能性はあるが、export の利用、例外変換、name と stack の観測可能性を追い切っていない。SHA256: 2063e67ea336fb201593d688c7da9a91bc02343cae4018aefc1d1a012c4741ef。
- 報告（未検証）: 観測・コード利用: src/runtime/cli.ts:225 の RunnerCliError は src/runtime/main.ts:1404 で認識され、その code が終了コードと失敗通知に使われる。src/repository/repository-identity.ts:800 は認識後に code で分岐し、src/runtime/runner-repository-setup.ts:227 も code を利用する。コードと分類を保持せず単純な Error に置換する根拠はない。SHA256: cli.ts 0798ef27258bbc23cc4f16a0a1e5e555f738e342cb6615099d72f8b76a7c4b4e、repository-identity.ts 56df0db65167b164059b2f970da78750a1103d5f480f1a6b245e243edf5098ad。
- 報告（未検証）: 未確認: 検索対象は指定された src と distribution の TypeScript／TSX、関連 tests、package.json、spec requirements と指定スキル。package.json には packaging 等のスクリプトも示されるが、それらのディレクトリは宣言された read_scope 外のため読んでいない。残る多数の tagged error、Object.assign による Error、組み込み例外のラップ、公開境界、関連要件・テストを個別に追跡していない。範囲内の検索だけでは動的利用や範囲外の消費者を否定できない。

## Follow-up

- 残りの一致ファイルについて factory ごとに本体、全 production caller、code・name・status・identity、関連テストと要件を追跡し、各候補の SHA256 と分類を補完する。
- 全 production scripts の inventory が必要な場合、現在の read_scope 外である packaging および package.json に記載された他のスクリプトディレクトリを読み取り範囲に明示的に追加する。
