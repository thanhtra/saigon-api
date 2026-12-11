import {
    IsBoolean,
    IsEnum,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    MinLength,
} from 'class-validator';
import { BookingStatus } from 'src/common/helpers/enum';

export class UpdateBookingDto {
    @IsOptional()
    @IsString()
    @MinLength(1)
    @MaxLength(150)
    customer_name?: string;

    @IsOptional()
    @IsString()
    @MinLength(1)
    @MaxLength(20)
    customer_phone?: string;

    @IsOptional()
    @IsString()
    @MaxLength(20)
    referrer_phone?: string | null;

    // null hoặc '' = xoá ghi chú
    @IsOptional()
    @IsString()
    customer_note?: string | null;

    @IsOptional()
    @IsString()
    admin_note?: string | null;

    // format: YYYY-MM-DDTHH:mm
    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, {
        message: 'viewing_at phải có dạng YYYY-MM-DDTHH:mm',
    })
    viewing_at?: string;

    @IsOptional()
    @IsEnum(BookingStatus)
    status?: BookingStatus;

    @IsOptional()
    @IsBoolean()
    is_paid_commission?: boolean;
}