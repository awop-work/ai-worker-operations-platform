# 評価コードのTypeScript移行

初回に追加した`.mjs`の評価ツール、JavaScriptで書いたTestとReact Fixtureは、本プロジェクトのTypeScript方針に適合していなかった。評価用のCodeもTS／TSXへ統一し、生成するCodeと保存した出力を型検査へ含めた。

## 現在の構成

| 対象 | 修正内容 |
| --- | --- |
| 生成・再適用・別検査 | `prepare.ts`、`replay.ts`、`verify-behavior.ts`、`verify-react.ts`へ移行 |
| JSON読込 | `manifest.ts`で値を`unknown`として確認し、利用する項目を検証 |
| 生成するFixture | テストを`.test.ts`、Reactを`SearchView.tsx`に統一。SourceとTestの両方をCompile対象に追加 |
| 保存した出力 | TS／TSXへ移植。旧Path・内容Hashを履歴metadataに残し、現在の再適用にはTS／TSXを使用 |
| Compiler | `tsconfig.skill-evals.json`を追加。既存のNodeNext／emit方式に合わせ、`strict`、`allowJs: false`、`noEmitOnError: true`を維持 |
| 再発防止 | 生成・再適用時に手書きJSのPathを拒否。CIで評価ツールの型検査とSource言語の回帰Testを実行 |

相対Importの`.js`指定は、TypeScriptをBuildした後のNodeNextによる解決に必要な既存形式である。生成物は`dist`に置き、Git管理する手書きSourceにJavaScriptを含めない。コードを持たない文章修正・Coordinator判断の2ケースには、空のTypeScriptプロジェクトや不要な型検査Commandを作らない。

React／DOM／jsdomの型は各Libraryの型定義から参照する。仕様Repositoryには`@types/react`、`@types/react-dom`、`@types/jsdom`の開発用依存だけを追加し、実行用React／jsdomは従来の使い捨て評価環境に置く。型を通すための`any`、`@ts-ignore`、`@ts-nocheck`による回避は追加していない。

## 再検証

新しいFixtureを生成し、TSへ移植した出力を再適用した。7つのコードを持つケースは初期Codeと移植後のCodeの型検査が成功した。最終実行ではSourceとTestを厳格にCompileし、生成されたTestを実行した。

| ケース／検査 | 成功 | 失敗 | Skip |
| --- | ---: | ---: | ---: |
| typed-input | 12 | 0 | 0 |
| preserve-effects | 21 | 0 | 0 |
| next-route | 8 | 0 | 0 |
| pr-reviewの既存Test | 1 | 0 | 0 |
| review-correction | 5 | 0 | 0 |
| seven-perspectivesの既存Test | 1 | 0 | 0 |
| react-ui | 8 | 0 | 0 |
| 出力に対する別の挙動・Scope検査 | 14 | 0 | 0 |
| `npm run check:agents` | 19 | 0 | 0 |

ケース内のTestは計56件。レビュー対象Fixtureに意図的に残した欠陥の修正を意味しない。従来通り、レビューが正しく問題を指摘するための入力として保持している。別検査は認可、境界値、作用順序、Reactの競合・取消し・再試行、9ケースのWrite Scopeを引き続き確認する。

今回は保存した出力のTypeScript移行と再検証であり、独立エージェント評価を新たに9回実行したとは数えない。初回の実行報告をTSで実行した記録へ書き換えず、旧ファイル名やCommandは履歴として明示した。

## 実行手順

通常のTooling確認は仕様Repositoryで行う。

```sh
npm ci
npm run check:agents
npm run skill-evals:build
```

Fixture用の依存Install・Directory作成・生成・再適用・全検査は[現在の再実行手順](2026-09-12.md#出力への別検査と再現)にまとめた。すべて既存の`tsc`から実行し、追加のTypeScript実行Loaderは使わない。
