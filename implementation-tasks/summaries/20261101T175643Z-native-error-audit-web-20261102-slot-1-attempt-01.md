# native-error-audit-web-20261102 実行Summary

- Task: native-error-audit-web-20261102
- Worker: slot-1
- Attempt: 4aa1dc5a-d071-49b8-ac41-d9b6db4dd904
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-01T17:56:43.368Z

## 実行結果

読み取り専用の調査で、共有のタグ付きエラー群と WeakSet による4種類の識別群を確認した。コードで区別される失敗を単純な Error に一括置換することはできない。一方、CLI availability の識別ガードは本番参照が見つからず、簡素化候補である。全候補の呼び出し経路・要件・テストの照合、および許可された範囲外にあるスクリプトの監査は未完了。

## 変更Path

- なし

## 検証

- rg --files src tests -g '*.ts' -g '*.tsx': src と tests の TypeScript／TSX ファイルを列挙した。
- rg -n 'createTaggedError|isTaggedError|new WeakSet|new WeakMap|function (create|is|normalize|to|make)[A-Za-z]*Error|Object\.assign\(new Error|new Error\(' src -g '*.ts' -g '*.tsx': 本番ソースの候補を検索した。命名に依存する検索であり、これだけで全候補を網羅した証明にはならない。
- rg -l 'createTaggedError|isTaggedError|new WeakSet|new WeakMap|Object\.assign\(new Error' src -g '*.ts' -g '*.tsx' | sort | xargs shasum -a 256: 検出された候補ファイル16件の SHA256 を取得した。
- テスト、ビルド、ブラウザー、ネットワーク接続: 契約に従い実行していない。

## Findings

- 報告（未検証）: 観察: src/app/tagged-error.ts は Error を生成せず、_tag と code を持つ凍結済みオブジェクトを生成する。isTaggedError は自身のデータプロパティを調べる構造的な判定であり、オブジェクトの発行元を WeakSet で確認する identity 判定ではない。タグ付きエラー群を Error に変更すると instanceof、stack、name、凍結状態、シリアライズやログの見え方が変わり得る。
- 報告（未検証）: 観察: src/browser/api-client.ts の BrowserApiClientError は Error に code、status、serverCode を付け、WeakSet で発行済みオブジェクトを判定する。本番の各 API 層は status や code を使って表示用の失敗へ変換する。tests/api-client.test.ts は名前、偽装オブジェクトの拒否、別モジュールの識別を検証している。これらの区別を確認せずに単純な Error へ置換できない。package.json は private: true だが、export されたシンボルの外部利用が存在しないことまでは確認できていない。
- 報告（未検証）: 観察: src/app/runner-settings/runner-settings-logic.ts の isRunnerCliAvailabilityError は src 内では定義以外に参照が見つからず、tests/runner-settings/logic.test.ts は identity とフィールドを検証する。提案: CLI availability の生成箇所と呼び出し側の catch をさらに確認したうえで、不要な identity ガードとメタデータを通常の Error に縮小する候補とする。公開利用がないことと、テストが実際の失敗動作を維持することの確認が必要。
- 報告（未検証）: 観察: 同じファイルの RunnerReleaseMetadataError は parse 処理の catch で発行済みエラーを再送出し、INVALID_RESPONSE と UNSAFE_DOWNLOAD_LINK は tests/runner-settings/logic.test.ts で区別されている。偽装値のテストもある。requirements/13-decisions.md の B-06 は安全な配布と不正な配布物の拒否を要求する。提案: 分類や検証を維持しつつ catch 境界を局所化できるか検討し、単なる WeakSet 削除を前提にしない。
- 報告（未検証）: 観察: src/app/request-impact-analysis-api.ts の WeakSet ガードは src/app/request-impact-analysis.tsx で ACCESS_DENIED の表示分岐に使われる。tests/request-impact-analysis.test.ts は INVALID_RESPONSE、ACCESS_DENIED、UNAVAILABLE を検証する。提案: 区別を残したまま例外の構造を簡素化できるか検討する。生の Error に揃えるだけでは権限拒否の表示が変わる。
- 報告（未検証）: 観察: src/app/project-dashboard/task-assignee-api.ts の receipt rejected エラーは WeakSet で識別され、reasonCode が利用者向けの復旧案内を選ぶ。tests/task-assignment/api.test.ts は通常の HTTP 409 と receipt rejection の区別を検証する。提案: サーバー応答の検証、reasonCode による表示、一般の 409 との区別を維持する。retryAt の全本番利用は未確認。
- 報告（未検証）: 観察: タグ付きエラーは current-user、human-gates、invite-acceptance、project-dashboard、project-maps、project-settings、request-center、request-contract-approval、runner-settings、task-finalizer で使われる。例として project-maps-api.ts は HTTP status と parse エラーを別の code に正規化し、project-maps.tsx は ACCESS_DENIED などで表示や再取得を分岐する。requirements/09-interface-and-artifacts.md は操作の拒否・失敗・完了の区別を要求する。提案: 各機能単位で呼び出しと表示を照合し、不要と判明した構築層のみを縮小する。全タグを一括削除する根拠はない。
- 報告（未検証）: 検証案: 実装時は、CLI availability の変更には既存 runner-settings logic テストを、release metadata には不正 URL・不正応答・偽装値の既存テストを、impact analysis と task assignment には各 API／画面テストを使う。共有 Browser API またはタグ付きエラーの変更は関連機能の異常系と既存テストをまとめて確認し、typecheck、変更ファイルの lint、git diff --check を実行する。新規テストは既存テストで観測できない変更に限る。
- 報告（未検証）: 候補 SHA256: src/app/current-user/current-user-api.ts e237f623dd12fb275c256ea09e48135b7c81248c4c882c44931cb24cef907ae2; src/app/human-gates/human-gates-api.ts 36d1731766bf30f5da9b237ea00849a00eb5523bd725d567f3cd5f7cb7073210; src/app/invite-acceptance/invite-acceptance-api.ts be207bb567fbe42380840e0b13ca70444e3b13f2bfb6b4aed592a58bc6bac2e7; src/app/project-dashboard/project-dashboard-api.ts 9310ee2961e3bae7662c9edad44f54efc83c50ca09504b45f7ed6904c6b5ae0c; src/app/project-dashboard/task-assignee-api.ts fdf0f1bb9c919e9643413a0cf6ea5ce5282ad0851ceb5c85fb5aa1eb68792c80; src/app/project-maps/project-maps-api.ts 99f9cc3fdd1c7d02c34708a0d3a46d19df9066334806791408d24c8181184c84; src/app/project-maps/project-maps-logic.ts 7a2954a7b8b6b2b52ce58ca776b8b88c8e609d409ac23e454083b25f9c58e66b; src/app/project-settings/project-settings-api.ts 213da97e833d7744fa06c48ce51c47aaaee7a27b76b987335c071bb1019d82cd.
- 報告（未検証）: 候補 SHA256: src/app/request-center/request-center-api.ts e2034be3481ee7d7f20b04c8bd79cb1da27d75ccea8e0ed01437dc6471019d7c; src/app/request-contract-approval-api.ts 5f42fc9d931d6f76f317c8c0800cdb30abf8320d8b032a5d2fb478d0c51a1275; src/app/request-impact-analysis-api.ts 236c20ae282fbe139b2e77ee3d483206c29e6649739fa7ef5523db7f6b4dc44a; src/app/runner-settings/runner-settings-api.ts 69f813edba21caedd9fdd0cf3cc645ce4ff5904a7e7381dc82a49af9fe72e09c; src/app/runner-settings/runner-settings-logic.ts 5bd40a05f0f502d827d19a95154dd771ffb2be22adce8605825a33d9b24a1843; src/app/tagged-error.ts cf13d1373c83834f94e93ad572ce64eed95f15390e028737bd9aa0b88ec992fb; src/app/task-finalizer/task-finalizer-api.ts e9e35ce7a016e0add5933d15b5dfc8d9e610a3ed6175bc5cbc90c25ec7bd7e7f; src/browser/api-client.ts b7f3d1d44be3569f7f67c4802e9b5f3508b81f00a3e52f6b8e03a47140df7be4.

## Follow-up

- スクリプトの監査対象パスを read_scope に明示し、残る全候補について本番 caller、code・name・status・identity、テスト、関連要件、公開境界を個別に追跡する。
- 候補の抽出を Error 派生の型、throw、catch、独自ガード、ラップ処理の検索でも補完し、未分類の候補に SHA256 と検証計画を付ける。
