# AWOP-10-35 実行Summary

- Worker: Coordinator
- Attempt: 関数化の照合・実DB検証
- Outcome: partial
- Execution Repository: control-plane / web / spec
- Updated At: 2026-10-24T23:34:00Z

## 実行結果

リファクタリング全体は未完了。ArtifactRepository本体と、保存・削除予約・保持期限・復旧に関わる内部5種類のクラス相当実装を、既存ファイル内の通常の生成関数へ置き換えた。型、操作、トランザクション、依存値の読み取り順を照合した。新しい中継ファイルは追加していない。

Webでは、担当者受領・影響分析・Runner設定で使う4種類のErrorクラスを、native Errorを返す生成関数と所有者別の識別関数へ移行した。全利用箇所と既存のUI・例外処理を確認した。

Safety負荷テストは、永続受領を要求するB09に合わせて、4回の成功応答、再送時の重複防止、操作Identity、safe-stop・Lease失効の状態を確認する形へ更新した。証拠の型・パーサー・集計・テストも対応させた。実DB検証で追加の不整合が見つかったため、受入には進めていない。

## 変更Path

- control-plane: `src/control-server/persistence/artifact-repository.ts`、`artifact-cleanup-repository.ts`、`artifact-lifecycle/`内の4実装と既存の生成呼び出し。
- web: `src/app/project-dashboard/task-assignee-api.ts`、`request-impact-analysis-api.ts`、`request-impact-analysis.tsx`、`runner-settings/runner-settings-logic.ts`と関連する既存テスト。
- control-plane: `tests/load/database-safety-product-paths-measurement.test.ts`、既存のStaging証拠契約・パーサー・テスト。
- 追加で、既存の認証付きResult計測ヘルパーとそのテストの修正を割り当てた。製品の受付条件は変更しない。

## 検証

- ArtifactRepository本体: 修正前後の既存ユニット41件、モック5件が成功、skip 0。3利用側ファイルの逆変換と498個の既存アサーションを照合した。
- Artifact内部5実装: 修正前後の既存ユニット41件、モック5件が成功、skip 0。45処理本体、32公開操作、477入力と106生成物の対応を確認した。動的getter相当の依存値は、元と同じ箇所で読み取る。
- Web Error移行: 既存33件と追加の識別境界4件、計37件が成功、skip 0。9ファイルの逆変換、対象外193ファイル、型検査・既存ローダーとの対応、既知例外の同一性を確認した。
- Safety証拠: 負荷テスト全体の型検査が成功し、旧TS2739は解消。オフライン6件が成功。新しい受領契約のテストは、変更前パーサーでは意図どおり失敗することを確認した。
- 安全なローカル実DB: 専用の使い捨てPostgreSQLを使用。通常のResult受領と再送の後、safe-stopで失敗した。作成したコンテナは所有者を確認して削除し、既存DBと共有Prisma Clientは変更していない。

## Findings

最初の実DB失敗は、負荷テストがSTOP結果に`COMPLETED`を送っていたため、現在の受付条件から409で拒否されたものだった。専用R4テストと同じ`SUCCEEDED`へ、該当値だけを変更したことを逆変換で確認した。

次の実DB実行では、既存の計測ヘルパーが`COMPLETED`しか許可しておらず、HTTP送信前に失敗した。このヘルパーの既存safe-stopテストも、`COMPLETED`に対して成功応答を返すモックを使っており、実際の受付条件を確認できていなかった。修正範囲を狭く判断していたため、ヘルパーと既存テストを追加対象とした。通常の完了結果と、既存の正規パーサーで認めるsafe-stop結果を区別して受け付ける方針である。

条件別のJev評価には保留が残る。Rootの差分・検証判断、実DBで判明した失敗、正式受入は分けて記録している。保留や過去の成功から、全体完了を推定しない。

## Follow-up

- 計測ヘルパーの正規safe-stop対応を確認し、新しい固定Snapshotで実DBの成功経路、起動失敗時の後始末、関連否定系を実行する。
- Artifactの実DB rollback・Project隔離・quota・競合も確認する。モック成功で代替しない。
- Webの担当者レスポンスと配布情報の複雑な条件は、独立した修正単位に分けて継続する。
- 他の残存クラス相当実装、未解消の既存DB失敗、全体回帰、Runner Native／未署名DMG、Web build／UIとCI負荷比較が残る。
- Commit、Push、公開、Deployは行っていない。
