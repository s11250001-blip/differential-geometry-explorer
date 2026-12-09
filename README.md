# Differential Geometry Explorer

繁體中文互動式微分幾何探索器，提供定理視覺化與曲面點型分類兩個分頁。

## 兩個探索分頁
1. **定理視覺化**：展示「若正則曲面沿正則曲線與固定平面相切，則曲線上的點為拋物點或平坦點」。以 z=y²、z=y⁴ 兩個模型呈現相切曲線、曲率與形狀算子。
2. **Point Type Explorer**：互動探索 Elliptic、Hyperbolic、Parabolic、Planar 四種點型。可分別調整 k₁、k₂，曲面、主曲率、平均曲率、高斯曲率與分類同步更新。

## 本機開發
```bash
npm install
npm run dev
```

## 測試與建置
```bash
npm test
npm run build
```

## 部署
使用 Vite，可匯入 Vercel。Framework Preset 選 Vite，Build Command 為 `npm run build`，Output Directory 為 `dist`。

## 數學慣例
對圖形曲面 z=f(x,y)，採向上單位法向量
\[
N=\frac{(-f_x,-f_y,1)}{\sqrt{1+f_x^2+f_y^2}}.
\]
第一基本形式係數為 E=1+f_x²、F=f_xf_y、G=1+f_y²；第二基本形式係數為 e=f_xx/W、f=f_xy/W、g=f_yy/W，其中 W=√(1+f_x²+f_y²)。形狀算子矩陣為 I⁻¹II，其特徵值為主曲率。
