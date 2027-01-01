package com.tinyschemes.app

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.PlatformTextStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// the website's colors
val Cream = Color(0xFFFBF1DD)
val Sand = Color(0xFFD9CEB6)
val Ink = Color(0xFF27343B)
val Soft = Color(0xFF5B6A71)
val Pink = Color(0xFFD62E67)
val Berry = Color(0xFF9C1C48)
val Gold = Color(0xFFFFC93C)
val Sea = Color(0xFF17707A)
val Butter = Color(0xFFFFF0C2)

fun hex(s: String): Color = Color(0xFF000000 or (s.removePrefix("#").toLongOrNull(16) ?: 0xFBF1DD))

/** Is white text easier to read on it? */
fun Color.isDark() = 0.3f * red + 0.59f * green + 0.11f * blue < 0.55f

// and its letters
@OptIn(ExperimentalTextApi::class)
private fun nunito(w: Int) = Font(R.font.nunito, FontWeight(w), variationSettings = FontVariation.Settings(FontVariation.weight(w)))
val Nunito = FontFamily(nunito(600), nunito(700), nunito(800))
val Baloo = FontFamily(Font(R.font.baloo, FontWeight.ExtraBold))

private fun say(size: Int, line: Int, w: Int = 700, f: FontFamily = Nunito) = TextStyle(fontFamily = f, fontWeight = FontWeight(w), fontSize = size.sp, lineHeight = line.sp, platformStyle = PlatformTextStyle(includeFontPadding = false))

/** Sizes of text. They grow with the phone's own setting */
object Say {
    val huge = say(32, 36, 800, Baloo)
    val title = say(27, 31, 800, Baloo)
    val part = say(22, 26, 800, Baloo)
    val head = say(17, 21, 800)
    val body = say(16, 22)
    val calm = say(16, 22, 600)
    val sub = say(15, 20, 600)
    val small = say(13, 18, 600)
    val tiny = say(12, 16, 800)
}

private val colors = lightColorScheme(
    primary = Pink, onPrimary = Color.White, primaryContainer = Color(0xFFFFD9E3), onPrimaryContainer = Berry,
    secondary = Sea, onSecondary = Color.White, secondaryContainer = Gold, onSecondaryContainer = Ink,
    tertiary = Gold, onTertiary = Ink, background = Cream, onBackground = Ink, surface = Cream, onSurface = Ink, surfaceVariant = Color.White, onSurfaceVariant = Soft,
    surfaceContainerLowest = Color.White, surfaceContainerLow = Cream, surfaceContainer = Color(0xFFFFF8E9), surfaceContainerHigh = Color(0xFFFFFBF2), surfaceContainerHighest = Color.White,
    surfaceTint = Cream, outline = Sand, outlineVariant = Color(0xFFEDE4CE), error = Berry, onError = Color.White, inverseSurface = Ink, inverseOnSurface = Color.White,
)

private val letters = Typography(
    displaySmall = Say.huge, headlineMedium = Say.title, headlineSmall = Say.title, titleLarge = Say.part, titleMedium = Say.head, titleSmall = Say.head,
    bodyLarge = Say.body, bodyMedium = Say.sub, bodySmall = Say.small, labelLarge = Say.head.copy(fontSize = 15.sp), labelMedium = Say.tiny, labelSmall = Say.tiny,
)

/** The app is always light, like its games */
@Composable
fun Look(content: @Composable () -> Unit) = MaterialTheme(colorScheme = colors, typography = letters) { CompositionLocalProvider(LocalContentColor provides Ink, content = content) }

val LocalShelf = staticCompositionLocalOf<Shelf> { error("no shelf") }

val Round = RoundedCornerShape(22.dp)

/** A card or a list: flat. Only the big pink buttons have an edge */
fun Modifier.paper(c: Color = Color.White, shape: Shape = Round) = clip(shape).background(c)

/** The games' big buttons */
@Composable
fun Chunky(tag: String, onClick: () -> Unit, modifier: Modifier = Modifier, plain: Boolean = false, enabled: Boolean = true, content: @Composable RowScope.() -> Unit) {
    val touch = remember { MutableInteractionSource() }
    val down by touch.collectIsPressedAsState()
    val shape = RoundedCornerShape(18.dp)
    Row(
        modifier.alpha(if (enabled) 1f else 0.45f).fillMaxWidth()
            .drawBehind { if (!plain) drawRoundRect(Berry, Offset(0f, 4.dp.toPx()), Size(size.width, size.height - 4.dp.toPx()), CornerRadius(18.dp.toPx())) }.padding(bottom = if (plain) 0.dp else 4.dp)
            .offset(y = if (down && !plain) 3.dp else 0.dp)
            .clip(shape).background(if (plain) Color.White else Pink)
            .clickable(touch, ripple(), enabled, role = Role.Button, onClick = onClick).testTag(tag)
            .defaultMinSize(minHeight = 54.dp).padding(horizontal = 16.dp, vertical = 10.dp),
        Arrangement.Center, Alignment.CenterVertically,
    ) { CompositionLocalProvider(LocalContentColor provides if (plain) Ink else Color.White) { content() } }
}

@Composable
fun Chunky(text: String, tag: String, modifier: Modifier = Modifier, plain: Boolean = false, enabled: Boolean = true, icon: ImageVector? = null, onClick: () -> Unit) = Chunky(tag, onClick, modifier, plain, enabled) {
    if (icon != null) Icon(icon, null, Modifier.padding(end = 10.dp).size(22.dp))
    Text(text, style = Say.part.copy(fontSize = 20.sp), textAlign = TextAlign.Center)
}

/** A small button in a row */
@Composable
fun Pill(text: String, tag: String, enabled: Boolean = true, onClick: () -> Unit) = Button(onClick, Modifier.testTag(tag), enabled, contentPadding = ButtonDefaults.ContentPadding) { Text(text, maxLines = 1) }

@Composable
fun Heading(text: String, modifier: Modifier = Modifier, style: TextStyle = Say.part) = Text(text, modifier.semantics { heading() }, Ink, style = style)

@Composable
fun Quiet(text: String, modifier: Modifier = Modifier, center: Boolean = false) = Text(text, modifier, Soft, style = Say.small, textAlign = if (center) TextAlign.Center else null)

@Composable
fun OneLine(text: String, style: TextStyle, color: Color = Ink, modifier: Modifier = Modifier) = Text(text, modifier, color, style = style, maxLines = 1, overflow = TextOverflow.Ellipsis)

/** A game's picture */
@Composable
fun Tile(g: String, modifier: Modifier = Modifier) {
    val i = LocalShelf.current.pic("app/tiles/$g.webp")
    Box(modifier.aspectRatio(1f).background(Gold)) { if (i != null) Image(i, null, Modifier.matchParentSize(), contentScale = ContentScale.Crop) }
}

/** Somebody's ant */
@Composable
fun FacePic(a: String, size: Dp, modifier: Modifier = Modifier, ring: Color = Color.Transparent) {
    val shelf = LocalShelf.current
    val i = shelf.ants[a] ?: if (a.isEmpty()) null else shelf.pic("hartfordcitygames/img/av-$a.webp")
    val edge = if (ring == Color.Transparent) 0.dp else 3.dp
    Box(modifier.size(size).clip(CircleShape).background(ring).padding(edge).clip(CircleShape).background(Gold), Alignment.Center) {
        if (i != null) Image(i, null, Modifier.matchParentSize(), contentScale = ContentScale.Crop) else Image(painterResource(R.drawable.ant_mark), null, Modifier.size(size * 0.7f))
    }
}

/** Up to three pictures, one over the other */
@Composable
fun Pile(faces: List<Face>) = Row(horizontalArrangement = Arrangement.spacedBy((-18).dp)) { faces.take(3).forEach { FacePic(it.a, 46.dp, ring = Color.White) } }
