# web-dashboard-settings-simple-review-20261102 実行Summary

- Task: web-dashboard-settings-simple-review-20261102
- Worker: slot-1
- Attempt: 1d760fe2-b3b0-4c3a-ab31-207662e907e6
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T09:49:07.497Z

## 実行結果

候補には、外部由来の Error をドメインエラーとして誤認し、任意のメッセージをコピーする問題があります。候補の baseline は現行ファイルと一致しました。

## 変更Path

- なし

## 検証

- baseline.json の SHA-256 と現行ファイルを比較: 記載された全ファイルが一致。
- 現行 src・tests と候補の差分およびエラー呼び出し元を読み取り専用で調査: テストは実行していません。

## Findings

- 報告（未検証）: [重要] 候補の web/src/app/project-dashboard/project-dashboard-api.ts:105 と web/src/app/project-settings/project-settings-api.ts:221 は、接頭辞付き message だけで Error を分類します。例えば外部 client が通常の Error('PROJECT_SETTINGS.VERSION_CONFLICT') を投げると、候補の toAutomationUpdateError はそれをドメインの競合として再生成し、project-settings.tsx:1288 の競合時再取得経路を実行します。Dashboard 側でも同様に誤分類されます。候補のテストは接頭辞のない Error を「通常の Error」として確認する一方、接頭辞付きの通常 Error を認識対象として扱っており、同じコードを持つ外部 Error を区別する受入条件を満たしていません。直接の標準 Error を維持するという指定と、同一 message の通常 Error を出自で区別する条件の両立方法を決める必要があります。
- 報告（未検証）: [重要] 同じ分類関数は接頭辞以降を列挙値として検証せず型アサーションしています。候補の web/src/app/project-dashboard/project-dashboard-api.ts:261 および web/src/app/project-settings/project-settings-api.ts:1190 などは、その文字列を新しい Error の message にコピーします。そのため、例えば接頭辞の後に非公開情報を含む外部 Error は、その情報を返却例外へ伝播します。追加の privateDetail プロパティはコピーされませんが、候補テストは message 自体の任意内容を検証していません。安全な固定コードへの限定と、外部例外の適切なフォールバックが必要です。
- 報告（未検証）: 現行の frozen Error と異なり、候補の Error は捕捉後に message を変更できます。分類は読み取り時の message に依存するため、共有された例外が UI の処理前に変更されれば、表示や VERSION_CONFLICT の再取得分岐が変わり得ます。調査した呼び出し元で実際に message を変更する処理は確認できず、既存の通常経路での発生は未確認です。Error の freeze を復活させることは指定されていません。
- 報告（未検証）: 候補に含まれる変更と現行 src・tests の参照を照合した範囲では、削除される PROJECT_DASHBOARD_ERROR_KIND と PROJECT_SETTINGS_ERROR_KIND の旧参照は候補外に残っていません。ステータス別の固定マッピング、Project scope 検査、非同期状態・retry・mutation の制御には、上記の分類変更以外に差分上の変更を確認していません。

## Follow-up

- 同一 message の外部 Error を区別する受入条件と、直接の標準 Error を使う設計の両立方法を決め、分類・コピーとそのテストを修正してください。
