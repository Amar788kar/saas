import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Angular's sanitizer strips <svg> from [innerHTML], which leaves icons empty.
 * Use ONLY with static SVG strings defined in code, never with user or API data.
 */
@Pipe({ name: 'trustedSvg', standalone: true })
export class TrustedSvgPipe implements PipeTransform {
  private sanitizer = inject(DomSanitizer);

  transform(svg: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
